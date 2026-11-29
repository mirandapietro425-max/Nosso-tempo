import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearVideoThumbnail,
  setVideoThumbnail,
  VIDEO_THUMBNAIL_FALLBACK,
  VIDEO_THUMBNAIL_FALLBACK_ALT,
} from '../js/companion/watchparty-thumbnail.js';

function fakeImage() {
  const listeners = new Map();
  return {
    dataset: {},
    hidden: true,
    alt: '',
    src: '',
    attributes: new Set(),
    addEventListener(type, handler) {
      const entries = listeners.get(type) || new Set();
      entries.add(handler);
      listeners.set(type, entries);
    },
    removeEventListener(type, handler) {
      listeners.get(type)?.delete(handler);
    },
    removeAttribute(name) {
      this.attributes.delete(name);
      if (name === 'src') this.src = '';
    },
    fire(type) {
      for (const handler of [...(listeners.get(type) || [])]) handler();
    },
    listenerCount(type) {
      return listeners.get(type)?.size || 0;
    },
  };
}

test('defines the supplied thumbnail with descriptive alternative text', () => {
  const image = fakeImage();
  assert.equal(setVideoThumbnail(image, { src: 'https://i.ytimg.com/vi/demo/hqdefault.jpg', alt: 'Miniatura do vídeo: noite de cinema' }), true);
  assert.equal(image.src, 'https://i.ytimg.com/vi/demo/hqdefault.jpg');
  assert.equal(image.alt, 'Miniatura do vídeo: noite de cinema');
  assert.equal(image.hidden, false);
  assert.equal(image.dataset.thumbnailFallback, 'false');
});

test('replaces a failed remote thumbnail with the local artwork and its alt text', () => {
  const image = fakeImage();
  setVideoThumbnail(image, { src: 'https://i.ytimg.com/vi/demo/hqdefault.jpg' });
  image.fire('error');
  assert.equal(image.src, VIDEO_THUMBNAIL_FALLBACK);
  assert.equal(image.alt, VIDEO_THUMBNAIL_FALLBACK_ALT);
  assert.equal(image.dataset.thumbnailFallback, 'true');
  assert.equal(image.hidden, false);
});

test('hides the image if the local fallback also fails', () => {
  const image = fakeImage();
  setVideoThumbnail(image, { src: 'https://i.ytimg.com/vi/demo/hqdefault.jpg' });
  image.fire('error');
  image.fire('error');
  assert.equal(image.hidden, true);
  assert.equal(image.listenerCount('error'), 0);
  assert.equal(image.listenerCount('load'), 0);
});

test('replacing a thumbnail detaches old handlers and resets fallback state', () => {
  const image = fakeImage();
  setVideoThumbnail(image, { src: 'https://i.ytimg.com/vi/first/hqdefault.jpg' });
  image.fire('error');
  assert.equal(image.dataset.thumbnailFallback, 'true');
  setVideoThumbnail(image, { src: 'https://i.ytimg.com/vi/second/hqdefault.jpg', alt: 'Outra miniatura' });
  assert.equal(image.src, 'https://i.ytimg.com/vi/second/hqdefault.jpg');
  assert.equal(image.alt, 'Outra miniatura');
  assert.equal(image.dataset.thumbnailFallback, 'false');
  assert.equal(image.listenerCount('error'), 1);
  image.fire('error');
  assert.equal(image.src, VIDEO_THUMBNAIL_FALLBACK);
});

test('clears a thumbnail and its listeners without setting a broken empty URL', () => {
  const image = fakeImage();
  setVideoThumbnail(image, { src: 'https://i.ytimg.com/vi/demo/hqdefault.jpg' });
  assert.equal(clearVideoThumbnail(image), true);
  assert.equal(image.hidden, true);
  assert.equal(image.src, '');
  assert.equal(image.alt, '');
  assert.equal(image.dataset.thumbnailFallback, undefined);
  assert.equal(image.listenerCount('error'), 0);
});
