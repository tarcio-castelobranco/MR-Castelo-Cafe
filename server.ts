import express from 'express';
import http from 'http';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import QRCode from 'qrcode';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function formatTlv(id: string, value: string): string {
  const len = String(Buffer.byteLength(value, 'utf8')).padStart(2, '0');
  return `${id}${len}${value}`;
}

function sanitizePixText(input: string, maxLen: number): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 .,-]/g, '')
    .trim()
    .slice(0, maxLen);
}

function buildPixBrCode(params: {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  amount: number;
  txid: string;
}): string {
  const cleanKey = params.pixKey.trim();
  const cleanName = sanitizePixText(params.merchantName || 'MR CASTELO CAFE', 25) || 'MR CASTELO CAFE';
  const cleanCity = sanitizePixText(params.merchantCity || 'BELO HORIZONTE', 15) || 'MINAS GERAIS';
  const cleanTxid = params.txid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || 'MRCASTELO';
  const amountStr = params.amount.toFixed(2);

  const merchantAccountInfo =
    formatTlv('00', 'br.gov.bcb.pix') +
    formatTlv('01', cleanKey);

  const additionalData = formatTlv('05', cleanTxid);

  const payloadWithoutCrc =
    formatTlv('00', '01') +
    formatTlv('26', merchantAccountInfo) +
    formatTlv('52', '0000') +
    formatTlv('53', '986') +
    formatTlv('54', amountStr) +
    formatTlv('58', 'BR') +
    formatTlv('59', cleanName) +
    formatTlv('60', cleanCity) +
    formatTlv('62', additionalData) +
    '6304';

  const crc = crc16Ccitt(payloadWithoutCrc);
  return payloadWithoutCrc + crc;
}

async function startServer() {
  const app = express();

  app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      gatewayConfigured: Boolean(process.env.PAYMENT_GATEWAY_TOKEN),
      webhookConfigured: Boolean(process.env.PIX_WEBHOOK_SECRET),
    });
  });

  app.post('/api/payments/pix', async (req, res) => {
    try {
      const { orderId, orderNumber, amount, customerEmail, customerName, pixKey, merchantName, merchantCity } = req.body ?? {};

      if (!orderId || typeof orderId !== 'string') {
        return res.status(400).json({ error: 'orderId é obrigatório.' });
      }
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ error: 'Valor inválido para cobrança Pix.' });
      }

      const txid = `MRC${String(orderNumber || orderId).replace(/[^a-zA-Z0-9]/g, '').slice(0, 20)}`;
      const gatewayToken = process.env.PAYMENT_GATEWAY_TOKEN?.trim();

      if (gatewayToken) {
        try {
          const mpResponse = await fetch('https://api.mercadopago.com/v1/payments', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${gatewayToken}`,
              'X-Idempotency-Key': orderId,
            },
            body: JSON.stringify({
              transaction_amount: Number(numericAmount.toFixed(2)),
              description: `Pedido ${orderNumber || orderId} - MR Castelo Café`,
              payment_method_id: 'pix',
              external_reference: orderId,
              payer: {
                email: typeof customerEmail === 'string' && customerEmail ? customerEmail : 'cliente@mrcastelocafe.com.br',
                first_name: typeof customerName === 'string' && customerName ? customerName : 'Cliente',
              },
            }),
          });

          const mpData = await mpResponse.json() as {
            id?: number | string;
            status?: string;
            point_of_interaction?: {
              transaction_data?: {
                qr_code?: string;
                qr_code_base64?: string;
              };
            };
          };

          if (mpResponse.ok && mpData?.point_of_interaction?.transaction_data?.qr_code) {
            const copyPaste = mpData.point_of_interaction.transaction_data.qr_code;
            const qrCodeDataUrl = await QRCode.toDataURL(copyPaste, { width: 320, margin: 2 });
            return res.json({
              gateway: 'mercadopago',
              mode: 'live_gateway',
              externalId: String(mpData.id ?? txid),
              txid,
              status: 'awaiting_payment',
              copyPaste,
              qrCodeDataUrl,
            });
          }
        } catch (gatewayErr) {
          console.error('Gateway Pix error:', gatewayErr);
        }
      }

      const resolvedPixKey = (typeof pixKey === 'string' && pixKey.trim()) || process.env.PIX_KEY?.trim() || '';
      if (!resolvedPixKey) {
        return res.status(422).json({
          error: 'Chave Pix ou token do gateway ainda não configurados pelo administrador.',
          gatewayConfigured: false,
        });
      }

      const copyPaste = buildPixBrCode({
        pixKey: resolvedPixKey,
        merchantName: typeof merchantName === 'string' ? merchantName : 'MR CASTELO CAFE',
        merchantCity: typeof merchantCity === 'string' ? merchantCity : 'BELO HORIZONTE',
        amount: numericAmount,
        txid,
      });

      const qrCodeDataUrl = await QRCode.toDataURL(copyPaste, {
        width: 320,
        margin: 2,
        color: {
          dark: '#2B1B14',
          light: '#FFFFFF',
        },
      });

      return res.json({
        gateway: 'emv_bcb_pix',
        mode: gatewayToken ? 'fallback_emv' : 'emv_configured_key',
        externalId: txid,
        txid,
        status: 'awaiting_payment',
        copyPaste,
        qrCodeDataUrl,
      });
    } catch (error) {
      console.error('Erro ao gerar cobrança Pix:', error);
      return res.status(500).json({ error: 'Falha ao gerar cobrança Pix.' });
    }
  });

  app.post('/api/payments/card-intent', async (req, res) => {
    const { orderId, amount, method } = req.body ?? {};
    if (!orderId || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Dados do pedido inválidos.' });
    }

    const gatewayToken = process.env.PAYMENT_GATEWAY_TOKEN?.trim();
    if (!gatewayToken) {
      return res.status(200).json({
        gatewayConfigured: false,
        status: 'awaiting_payment',
        method: method === 'debit_card' ? 'debit_card' : 'credit_card',
        message: 'Pedido registrado como aguardando pagamento. Para captura automática de cartão, configure PAYMENT_GATEWAY_TOKEN nas variáveis de ambiente.',
      });
    }

    return res.status(200).json({
      gatewayConfigured: true,
      status: 'awaiting_payment',
      method: method === 'debit_card' ? 'debit_card' : 'credit_card',
      reference: `CARD-${String(orderId).slice(0, 12)}`,
    });
  });

  app.post('/api/payments/webhook', (req, res) => {
    const webhookSecret = process.env.PIX_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      return res.status(503).json({ error: 'PIX_WEBHOOK_SECRET não configurado no servidor.' });
    }

    const signature = String(req.headers['x-webhook-signature'] || req.headers['x-signature'] || '');
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body ?? {}));
    const expectedHmac = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedHmac);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(401).json({ error: 'Assinatura de webhook inválida.' });
    }

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'Payload JSON inválido.' });
    }

    return res.status(200).json({
      received: true,
      verified: true,
      eventType: payload.type || payload.action || 'payment.updated',
    });
  });

  const httpServer = http.createServer(app);

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: {
          server: httpServer,
        },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`MR Castelo Café server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
