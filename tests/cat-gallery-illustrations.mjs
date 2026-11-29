import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

import { CAT_COAT_PROFILES, initCatGallery } from '../js/cat-gallery.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const moduleUrl = new URL('../js/cat-gallery.js', import.meta.url);
const pageUrl = new URL('../index.html', import.meta.url);

const expectedProfiles = [
  { id: 'orange-yellow', label: 'Laranja e amarelo', primary: '#d98643', secondary: '#f3cd72', marking: 'band' },
  { id: 'black', label: 'Preto', primary: '#292b34', secondary: '#434650', marking: 'none' },
  { id: 'black-white', label: 'Preto e branco', primary: '#292b34', secondary: '#fffaf1', marking: 'split' },
  { id: 'tabby', label: 'Rajado', primary: '#8b8177', secondary: '#514a48', marking: 'stripes' },
  { id: 'gray', label: 'Cinza', primary: '#8f98a1', secondary: '#b8bec3', marking: 'none' },
  { id: 'white-gray', label: 'Branco com cinza', primary: '#fffaf1', secondary: '#9099a3', marking: 'patch' },
];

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
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return this.attributes[name] ?? null;
  }

  appendChild(child) {
    if (child.nodeType === 11) {
      for (const fragmentChild of [...child.children]) this.appendChild(fragmentChild);
      child.children.length = 0;
      return child;
    }
    this.children.push(child);
    return child;
  }

  append(...children) {
    for (const child of children) this.appendChild(child);
  }

  replaceChildren(...children) {
    this.children.length = 0;
    this.append(...children);
  }
}

function renderGalleryWithFakeDocument() {
  const previousDocument = globalThis.document;
  const root = new FakeElement(null, 'section');
  const grid = new FakeElement(null, 'div');
  root.querySelector = (selector) => selector === '[data-cat-gallery]' ? grid : null;

  globalThis.document = {
    getElementById(id) {
      return id === 'sec-gatinhos' ? root : null;
    },
    createElement(tagName) {
      return new FakeElement(null, tagName);
    },
    createElementNS(namespaceURI, tagName) {
      return new FakeElement(namespaceURI, tagName);
    },
    createDocumentFragment() {
      return new FakeElement(null, '#document-fragment', 11);
    },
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
  return [root, ...root.children.flatMap((child) => elementsInTree(child))];
}

test('preserva exatamente os seis perfis, IDs, rótulos, ordem e pelagens', () => {
  assert.equal(CAT_COAT_PROFILES.length, 6);
  assert.deepEqual(CAT_COAT_PROFILES.map((profile) => ({ ...profile })), expectedProfiles);
});

test('renderiza seis cartões com SVG local e mantém silhueta, estrutura e viewBox', () => {
  const { root, grid } = renderGalleryWithFakeDocument();

  assert.equal(root.dataset.galleryReady, 'true');
  assert.equal(root.getAttribute('aria-busy'), 'false');
  assert.equal(grid.children.length, 6);

  for (const [index, card] of grid.children.entries()) {
    const profile = expectedProfiles[index];
    const [figure, swatches] = card.children;
    const [svg, caption] = figure.children;

    assert.equal(card.tagName, 'article');
    assert.equal(figure.tagName, 'figure');
    assert.equal(caption.tagName, 'figcaption');
    assert.equal(caption.textContent, profile.label);
    assert.equal(swatches.children.length, 2);
    assert.deepEqual(swatches.children.map((swatch) => swatch.style.backgroundColor), [profile.primary, profile.secondary]);

    assert.equal(svg.tagName, 'svg');
    assert.equal(svg.namespaceURI, SVG_NS);
    assert.equal(svg.getAttribute('viewBox'), '0 0 220 170');
    assert.equal(svg.getAttribute('aria-hidden'), 'true');
    assert.equal(svg.getAttribute('focusable'), 'false');

    const [title, body, head, ears] = svg.children;
    assert.equal(title.tagName, 'title');
    assert.equal(title.textContent, `Ilustração esquemática: ${profile.label}`);
    assert.equal(body.tagName, 'ellipse');
    assert.deepEqual(
      ['cx', 'cy', 'rx', 'ry', 'fill'].map((attribute) => body.getAttribute(attribute)),
      ['110', '120', '61', '39', profile.primary],
    );
    assert.equal(head.tagName, 'path');
    assert.equal(head.getAttribute('d'), 'M54 83 44 28 86 54Q110 42 134 54L176 28 166 83Q160 116 110 119Q60 116 54 83Z');
    assert.equal(ears.tagName, 'path');
    assert.equal(ears.getAttribute('d'), 'M51 45 46 33 70 54M169 45 174 33 150 54');

    const svgTree = elementsInTree(svg);
    assert.ok(svgTree.every((node) => node.namespaceURI === SVG_NS));
    assert.ok(svgTree.every((node) => node.getAttribute('id') === null));
    for (const node of svgTree) {
      assert.ok(Object.keys(node.attributes).every((name) => !/^(?:href|xlink:href|src)$/i.test(name)));
      for (const value of Object.values(node.attributes)) {
        assert.doesNotMatch(value, /https?:\/\/|url\s*\(|data:/i);
      }
    }
  }
});

test('mantém o rosto na posição local e desenha seus elementos por último', () => {
  const { grid } = renderGalleryWithFakeDocument();

  for (const card of grid.children) {
    const svg = card.children[0].children[0];
    const face = svg.children.slice(-3);
    assert.deepEqual(face.map((node) => node.tagName), ['ellipse', 'ellipse', 'path']);
    assert.deepEqual(
      face.slice(0, 2).map((eye) => ({
        cx: eye.getAttribute('cx'),
        cy: eye.getAttribute('cy'),
        rx: eye.getAttribute('rx'),
        ry: eye.getAttribute('ry'),
      })),
      [
        { cx: '90', cy: '84', rx: '4', ry: '5' },
        { cx: '130', cy: '84', rx: '4', ry: '5' },
      ],
    );
    assert.equal(face[2].getAttribute('d'), 'M105 96Q110 101 115 96M110 100V104M110 104Q105 109 101 106M110 104Q115 109 119 106');
  }
});

test('preserva o aviso visível de que as ilustrações são esquemáticas', async () => {
  const html = await readFile(pageUrl, 'utf8');
  const section = html.match(/<section\b[^>]*\bid="sec-gatinhos"[^>]*>([\s\S]*?)<\/section>/i);
  assert.ok(section, 'a seção local de gatinhos deve existir');

  const notice = section[1].match(/<p\b(?=[^>]*\bclass="[^"]*\bcat-gallery-caption\b[^"]*")([^>]*)>([\s\S]*?)<\/p>/i);
  assert.ok(notice, 'o aviso deve existir como parágrafo visível');
  assert.doesNotMatch(notice[1], /\bhidden\b|aria-hidden\s*=\s*["']true|display\s*:\s*none/i);
  assert.match(notice[2], /Os desenhos são esquemáticos; as cores são interpretações visuais provisórias, não retratos nem identificações dos gatos reais\./);
});

test('não usa inserção de HTML no módulo da galeria', async () => {
  const source = await readFile(moduleUrl, 'utf8');
  assert.doesNotMatch(source, /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/);
});
