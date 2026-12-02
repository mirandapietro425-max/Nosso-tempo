import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

import { CAT_PHOTO_STORAGE_KEY, CAT_PROFILES, initCatGallery } from '../js/cat-gallery.js';

const moduleUrl = new URL('../js/cat-gallery.js', import.meta.url);
const pageUrl = new URL('../index.html', import.meta.url);
const expectedNames = ['Xucruto', 'Alemão', 'Juanita', 'Laydi', 'Atena', 'Sofia'];
const svgNamespace = 'http://www.w3.org/2000/svg';

class FakeElement {
  constructor(namespaceURI, tagName, nodeType = 1) {
    this.namespaceURI = namespaceURI;
    this.tagName = tagName;
    this.nodeType = nodeType;
    this.attributes = {};
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.textContent = '';
    this.hidden = false;
  }

  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  appendChild(child) {
    if (child.nodeType === 11) {
      for (const fragmentChild of [...child.children]) this.appendChild(fragmentChild);
      child.children.length = 0;
      return child;
    }
    this.children.push(child);
    return child;
  }
  append(...children) { for (const child of children) this.appendChild(child); }
  replaceChildren(...children) { this.children.length = 0; this.append(...children); }
}

function renderGalleryWithFakeDocument() {
  const previousDocument = globalThis.document;
  const root = new FakeElement(null, 'section');
  const grid = new FakeElement(null, 'div');
  root.querySelector = selector => selector === '[data-cat-gallery]' ? grid : null;
  globalThis.document = {
    getElementById(id) { return id === 'sec-gatinhos' ? root : null; },
    createElement(tagName) { return new FakeElement(null, tagName); },
    createElementNS(namespaceURI, tagName) { return new FakeElement(namespaceURI, tagName); },
    createDocumentFragment() { return new FakeElement(null, '#document-fragment', 11); },
  };
  try {
    initCatGallery();
    return { root, grid };
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
}

function elementsInTree(root) {
  return [root, ...root.children.flatMap(child => elementsInTree(child))];
}

test('preserva exatamente os seis nomes informados, na ordem combinada', () => {
  assert.equal(CAT_PROFILES.length, 6);
  assert.deepEqual(CAT_PROFILES.map(profile => profile.name), expectedNames);
  assert.deepEqual(CAT_PROFILES.map(profile => profile.id), ['xucruto', 'alemao', 'juanita', 'laydi', 'atena', 'sofia']);
  assert.equal(CAT_PHOTO_STORAGE_KEY, 'nt-cat-gallery-photos-v1');
});

test('renderiza seis cartões com slot de foto e nome abaixo', () => {
  const { root, grid } = renderGalleryWithFakeDocument();
  assert.equal(root.dataset.galleryReady, 'true');
  assert.equal(root.getAttribute('aria-busy'), 'false');
  assert.equal(grid.children.length, 6);

  for (const [index, card] of grid.children.entries()) {
    const [frame, name, input, choose, status, remove] = card.children;
    assert.equal(card.tagName, 'article');
    assert.equal(card.getAttribute('data-cat-id'), null);
    assert.equal(card.dataset.catId, CAT_PROFILES[index].id);
    assert.equal(frame.tagName, 'div');
    assert.equal(frame.getAttribute('role'), 'group');
    assert.equal(name.tagName, 'h3');
    assert.equal(name.textContent, expectedNames[index]);
    assert.equal(input.tagName, 'input');
    assert.equal(input.type, 'file');
    assert.equal(input.accept, 'image/jpeg,image/png,image/webp,image/gif');
    assert.equal(choose.tagName, 'label');
    assert.equal(choose.textContent, 'Colocar foto');
    assert.equal(status.textContent, 'Ainda sem foto');
    assert.equal(remove.hidden, true);
  }
});

function svgSnapshot(node) {
  return {
    namespaceURI: node.namespaceURI,
    tagName: node.tagName,
    attributes: { ...node.attributes },
    children: node.children.map(svgSnapshot),
  };
}

test('usa a mesma ilustração SVG genérica em todos os espaços sem foto', () => {
  const { grid } = renderGalleryWithFakeDocument();
  const signatures = grid.children.map(card => {
    const [svg, label] = card.children[0].children[0].children;
    assert.equal(svg.namespaceURI, svgNamespace);
    assert.equal(svg.tagName, 'svg');
    assert.equal(svg.getAttribute('viewBox'), '0 0 160 120');
    assert.equal(svg.getAttribute('aria-hidden'), 'true');
    assert.equal(svg.getAttribute('focusable'), 'false');
    assert.ok(svg.children.some(child => child.tagName === 'path'));
    for (const path of svg.children.filter(child => child.tagName === 'path')) {
      const coordinates = path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number);
      assert.equal(coordinates.length % 2, 0);
      for (let index = 0; index < coordinates.length; index += 2) {
        assert.ok(coordinates[index] >= 0 && coordinates[index] <= 160);
        assert.ok(coordinates[index + 1] >= 0 && coordinates[index + 1] <= 120);
      }
    }
    assert.equal(label.textContent, 'Adicionar foto');
    return svgSnapshot(svg);
  });
  assert.equal(signatures.length, 6);
  assert.deepEqual(signatures, Array(6).fill(signatures[0]));
});

test('mantém as fotos locais sem inserir HTML cru ou referências remotas', async () => {
  const source = await readFile(moduleUrl, 'utf8');
  assert.doesNotMatch(source, /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/);
  assert.doesNotMatch(source.replaceAll(svgNamespace, ''), /https?:\/\//i);
  assert.match(source, /createElementNS/);
  assert.match(source, /localStorage/);
});

test('mantém nomes e instruções do mural no HTML', async () => {
  const html = await readFile(pageUrl, 'utf8');
  const section = html.match(/<section\b[^>]*\bid="sec-gatinhos"[^>]*>([\s\S]*?)<\/section>/i);
  assert.ok(section);
  assert.match(section[1], /data-cat-gallery/);
  assert.match(section[1], /cat-mural-accent\.png/);
  assert.match(section[1], /fotos reais|foto certa|fotos ficam somente neste aparelho/i);
  assert.match(section[1], /ilustração genérica e esquemática não representa a aparência real dos gatos/i);
});

test('preserva o aviso de que não há associação inventada a tutores', async () => {
  const html = await readFile(pageUrl, 'utf8');
  assert.match(html, /não associei os gatos a Pietro ou Emilly/i);
});
