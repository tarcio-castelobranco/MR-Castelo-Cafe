export const STUDIO_IMAGE_GALLERY = [
  {
    label: 'Plantação em Minas Gerais (Hero)',
    url: '/src/assets/images/hero_minas_plantation_1796487350077.jpg',
  },
  {
    label: 'Torrefação Artesanal Mineira',
    url: '/src/assets/images/origin_minas_roastery_1796487350010.jpg',
  },
  {
    label: 'Embalagem Grãos Gourmet',
    url: '/src/assets/images/product_castelo_graos_1796487350366.jpg',
  },
  {
    label: 'Xícara Espresso e Café Moído',
    url: '/src/assets/images/product_castelo_moido_1796487350580.jpg',
  },
  {
    label: 'Kit Degustação e Coador',
    url: '/src/assets/images/product_castelo_kit_1796487351126.jpg',
  },
  {
    label: 'Acessórios e Caneca Cerâmica',
    url: '/src/assets/images/product_castelo_acessorio_1796487351279.jpg',
  },
];

export function compressImageFile(file: File, maxWidth = 900, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Contexto gráfico indisponível.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
