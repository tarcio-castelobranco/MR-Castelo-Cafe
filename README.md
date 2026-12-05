# MR Castelo Café — Loja Virtual & Painel Administrativo

Plataforma completa de comércio eletrônico para a marca **MR Castelo Café**, desenvolvida com **React, TypeScript, Vite, Tailwind CSS, Express** e **Firebase (Firestore + Authentication)**.

## Funcionalidades Implementadas

- **Loja Virtual Editorial (Mobile & Desktop + PWA instalável)**:
  - Banner principal editável pelo administrador (`O verdadeiro sabor de Minas.`).
  - Catálogo dinâmico conectado ao banco de dados com pesquisa, filtros por categoria e ordenação.
  - Página individual de produto com galeria, variações de peso/moagem, estoque em tempo real e produtos relacionados.
  - Carrinho persistente salvo em `localStorage`, com validação de cupons e cálculo de frete por CEP.
  - Seções institucionais editáveis sobre a origem em Minas Gerais, tradição cafeeira, contatos e newsletter.
- **Checkout & Pagamentos**:
  - Autenticação Google (Firebase Auth), seleção entre Entrega em Domicílio e Retirada no Local, cadastro de múltiplos endereços.
  - Criação atômica de pedido com transação (`runTransaction`) que verifica e decrementa o estoque simultaneamente para evitar venda dupla da última unidade.
  - Geração real de **Pix EMV (QR Code + Copia e Cola)** via `/api/payments/pix` e rota de webhook `/api/payments/webhook` com validação HMAC-SHA256.
- **Painel Administrativo Completo (Zero-Code)**:
  - Dashboard com faturamento diário, mensal, pedidos pendentes, alertas de estoque baixo e gráfico de vendas dos últimos 7 dias.
  - Gestão completa de Produtos (adicionar, editar, duplicar, ativar/desativar, excluir, upload de fotos com compressão automática e variações de peso).
  - Gestão de Categorias, Estoque (entradas, saídas, ajustes e histórico de movimentações), Pedidos (status e rastreio), Clientes, Cupons, Promoções, Banners, Relatórios (com exportação CSV), Zonas de Entrega por CEP e Conteúdo da Marca.

## Instalação e Execução Local

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Configure as variáveis de ambiente (conforme `.env.example`) no painel Secrets ou `.env`:
   - `PAYMENT_GATEWAY_TOKEN`: token de acesso do gateway (ex.: Mercado Pago) para cobranças Pix/cartão via API.
   - `PIX_WEBHOOK_SECRET`: segredo HMAC-SHA256 para validar confirmações recebidas em `/api/payments/webhook`.
   - `PIX_KEY`: chave Pix padrão caso opte por cobrança EMV direta (também configurável no Painel Administrativo em *Configurações*).
3. Inicie o servidor de desenvolvimento (Express + Vite):
   ```bash
   npm run dev
   ```
4. Para build e execução em produção:
   ```bash
   npm run build
   npm start
   ```

## Primeiro Uso como Administrador

1. Acesse **Entrar** no menu superior e faça login com a conta administrativa (`tarciocastelo@gmail.com`).
2. Abra o **Painel Admin** no menu superior.
3. Clique em **Publicar catálogo inicial de demonstração** para gravar as categorias, produtos iniciais, banner, cupons e zonas de entrega no banco de dados e começar a editar ou cadastrar seus próprios produtos.
