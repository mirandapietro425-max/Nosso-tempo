export const VIDEO_THUMBNAIL_FALLBACK = '/assets/cinema-inbox-placeholder.webp';
export const VIDEO_THUMBNAIL_FALLBACK_ALT = 'Arte ilustrativa de um bilhete vinho com uma rosa aquarelada; miniatura do vídeo indisponível.';

const handlersByImage = new WeakMap();

function detachHandlers(image) {
  const handlers = handlersByImage.get(image);
  if (!handlers) return;
  image.removeEventListener?.('error', handlers.onError);
  image.removeEventListener?.('load', handlers.onLoad);
  handlersByImage.delete(image);
}

/**
 * Define uma miniatura e troca para a arte local na primeira falha.
 * Se a própria arte local não carregar, a imagem é ocultada em vez de
 * manter um ícone quebrado. Não busca nem envia qualquer outro recurso.
 */
export function setVideoThumbnail(image, {
  src,
  alt = 'Miniatura do vídeo recebido',
  fallbackSrc = VIDEO_THUMBNAIL_FALLBACK,
  fallbackAlt = VIDEO_THUMBNAIL_FALLBACK_ALT,
} = {}) {
  if (!image || !image.dataset || typeof image.addEventListener !== 'function') return false;
  if (typeof src !== 'string' || !src.trim()) return clearVideoThumbnail(image);

  detachHandlers(image);
  image.hidden = false;
  image.alt = alt;
  image.dataset.thumbnailFallback = 'false';

  const cleanup = () => detachHandlers(image);
  const onLoad = () => cleanup();
  const onError = () => {
    if (image.dataset.thumbnailFallback === 'true') {
      image.hidden = true;
      cleanup();
      return;
    }
    image.dataset.thumbnailFallback = 'true';
    image.alt = fallbackAlt;
    image.src = fallbackSrc;
  };

  handlersByImage.set(image, { onError, onLoad });
  image.addEventListener('error', onError);
  image.addEventListener('load', onLoad);
  image.src = src.trim();
  return true;
}

export function clearVideoThumbnail(image) {
  if (!image || !image.dataset) return false;
  detachHandlers(image);
  image.hidden = true;
  image.alt = '';
  delete image.dataset.thumbnailFallback;
  image.removeAttribute?.('src');
  return true;
}
