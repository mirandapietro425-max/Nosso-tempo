const EFFECTS = Object.freeze({
  natural: { label: 'Natural', filter: 'none' },
  warm: { label: 'Dourado', filter: 'sepia(0.18) saturate(1.16) contrast(1.04)' },
  vintage: { label: 'Vintage', filter: 'sepia(0.48) contrast(0.92) brightness(1.05)' },
  mono: { label: 'Preto e branco', filter: 'grayscale(1) contrast(1.08)' },
  dreamy: { label: 'Suave', filter: 'brightness(1.08) saturate(0.82) blur(0.15px)' },
});

export function getPhotoEffects() {
  return Object.entries(EFFECTS).map(([id, value]) => ({ id, ...value }));
}

export async function applyPhotoEffect(file, effect = 'natural') {
  if (!(file instanceof Blob)) throw new Error('Arquivo de foto inválido.');
  const selected = EFFECTS[effect] || EFFECTS.natural;
  if (selected.filter === 'none') return file;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Não foi possível preparar o efeito da foto.');
  context.filter = selected.filter;
  context.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(new File([blob], file.name || 'foto.webp', { type: blob.type || 'image/jpeg' })) : reject(new Error('Não foi possível gerar a foto com efeito.')), 'image/jpeg', 0.92);
  });
}
