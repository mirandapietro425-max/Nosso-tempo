const SVG_NS = 'http://www.w3.org/2000/svg';

export const CAT_COAT_PROFILES = Object.freeze([
  Object.freeze({ id: 'orange-yellow', label: 'Laranja e amarelo', primary: '#d98643', secondary: '#f3cd72', marking: 'band' }),
  Object.freeze({ id: 'black', label: 'Preto', primary: '#292b34', secondary: '#434650', marking: 'none' }),
  Object.freeze({ id: 'black-white', label: 'Preto e branco', primary: '#292b34', secondary: '#fffaf1', marking: 'split' }),
  Object.freeze({ id: 'tabby', label: 'Rajado', primary: '#8b8177', secondary: '#514a48', marking: 'stripes' }),
  Object.freeze({ id: 'gray', label: 'Cinza', primary: '#8f98a1', secondary: '#b8bec3', marking: 'none' }),
  Object.freeze({ id: 'white-gray', label: 'Branco com cinza', primary: '#fffaf1', secondary: '#9099a3', marking: 'patch' }),
]);

function svgElement(name, attrs = {}) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
  return element;
}

function makeIllustration(profile) {
  const svg = svgElement('svg', { viewBox: '0 0 220 170', class: 'cat-coat-illustration', 'aria-hidden': 'true', focusable: 'false' });
  const title = svgElement('title');
  title.textContent = `Ilustração esquemática: ${profile.label}`;
  svg.appendChild(title);

  const body = svgElement('ellipse', { cx: 110, cy: 120, rx: 61, ry: 39, fill: profile.primary });
  const head = svgElement('path', { d: 'M54 83 44 28 86 54Q110 42 134 54L176 28 166 83Q160 116 110 119Q60 116 54 83Z', fill: profile.primary, stroke: '#51434b', 'stroke-width': 3, 'stroke-linejoin': 'round' });
  const ears = svgElement('path', { d: 'M51 45 46 33 70 54M169 45 174 33 150 54', fill: 'none', stroke: profile.secondary, 'stroke-width': 6, 'stroke-linecap': 'round' });
  svg.append(body, head, ears);

  // Traços internos nas orelhas e na testa, longe da área dos olhos.
  svg.appendChild(svgElement('path', { d: 'M55 39Q59 44 64 49M165 39Q161 44 156 49', fill: 'none', stroke: profile.secondary, 'stroke-opacity': '.55', 'stroke-width': 2, 'stroke-linecap': 'round' }));

  if (profile.marking === 'band') {
    svg.appendChild(svgElement('path', { d: 'M69 61Q76 66 83 64M137 64Q144 66 151 61M67 72Q74 76 81 74M139 74Q146 76 153 72', fill: 'none', stroke: profile.secondary, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: '.9' }));
  } else if (profile.marking === 'split') {
    svg.appendChild(svgElement('path', { d: 'M146 56Q158 59 164 76Q160 89 146 96Q151 78 146 56Z', fill: profile.secondary, opacity: '.96' }));
  } else if (profile.marking === 'stripes') {
    svg.appendChild(svgElement('path', { d: 'M64 89Q71 93 78 97M67 103Q74 107 81 109M142 97Q149 93 156 89M139 109Q146 107 153 103', fill: 'none', stroke: profile.secondary, 'stroke-width': 5, 'stroke-linecap': 'round' }));
  } else if (profile.marking === 'patch') {
    svg.appendChild(svgElement('path', { d: 'M146 56Q158 59 164 76L159 87Q151 92 143 84Q149 72 146 56Z', fill: profile.secondary, opacity: '.96' }));
    svg.appendChild(svgElement('path', { d: 'M71 113Q82 101 97 108L104 129Q85 136 71 126Z', fill: profile.secondary, opacity: '.9' }));
  }

  // Realces universais de pelo e separação discreta das patas, dentro do corpo.
  svg.appendChild(svgElement('path', { d: 'M94 51Q110 46 126 51M100 128Q110 132 120 128M88 145Q90 150 88 154M132 145Q130 150 132 154', fill: 'none', stroke: profile.secondary, 'stroke-opacity': '.42', 'stroke-width': 2, 'stroke-linecap': 'round' }));

  // Desenhar o rosto por último mantém marcações e detalhes longe dos olhos.
  svg.appendChild(svgElement('ellipse', { cx: 90, cy: 84, rx: 4, ry: 5, fill: '#302631' }));
  svg.appendChild(svgElement('ellipse', { cx: 130, cy: 84, rx: 4, ry: 5, fill: '#302631' }));
  svg.appendChild(svgElement('path', { d: 'M105 96Q110 101 115 96M110 100V104M110 104Q105 109 101 106M110 104Q115 109 119 106', fill: 'none', stroke: '#51434b', 'stroke-width': 2, 'stroke-linecap': 'round' }));
  return svg;
}

export function initCatGallery() {
  const root = document.getElementById('sec-gatinhos');
  const grid = root?.querySelector('[data-cat-gallery]');
  if (!root || !grid || root.dataset.galleryReady === 'true') return;
  root.dataset.galleryReady = 'true';
  const fragment = document.createDocumentFragment();

  for (const profile of CAT_COAT_PROFILES) {
    const card = document.createElement('article');
    card.className = 'cat-coat-card';
    const figure = document.createElement('figure');
    figure.className = 'cat-coat-figure';
    figure.appendChild(makeIllustration(profile));
    const caption = document.createElement('figcaption');
    caption.textContent = profile.label;
    figure.appendChild(caption);
    card.appendChild(figure);
    const swatches = document.createElement('div');
    swatches.className = 'cat-coat-swatches';
    swatches.setAttribute('aria-label', `Cores ilustrativas: ${profile.label}`);
    for (const color of [profile.primary, profile.secondary]) {
      const swatch = document.createElement('span');
      swatch.className = 'cat-coat-swatch';
      swatch.style.backgroundColor = color;
      swatch.setAttribute('aria-hidden', 'true');
      swatches.appendChild(swatch);
    }
    card.appendChild(swatches);
    fragment.appendChild(card);
  }

  grid.replaceChildren(fragment);
  root.setAttribute('aria-busy', 'false');
}
