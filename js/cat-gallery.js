const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const MAX_PHOTO_STORAGE_CHARS = 3.5 * 1024 * 1024;
export const CAT_PHOTO_STORAGE_KEY = 'nt-cat-gallery-photos-v1';
export const CAT_STATE_STORAGE_KEY = 'nt-cat-gallery-states-v1';

export const CAT_PROFILES = Object.freeze([
  Object.freeze({ id: 'xucruto', name: 'Xucruto' }),
  Object.freeze({ id: 'alemao', name: 'Alemão' }),
  Object.freeze({ id: 'juanita', name: 'Juanita' }),
  Object.freeze({ id: 'laydi', name: 'Laydi' }),
  Object.freeze({ id: 'atena', name: 'Atena' }),
  Object.freeze({ id: 'sofia', name: 'Sofia' }),
]);

export const CAT_STATES = Object.freeze({
  curioso: 'Curioso',
  brincando: 'Brincando',
  dormindo: 'Dormindo',
  fome: 'Com fome',
  piano: 'No piano',
});

// Mantém as fotos somente neste aparelho; não há upload nem sincronização remota.
function readPhotoMap() {
  try {
    const value = JSON.parse(localStorage.getItem(CAT_PHOTO_STORAGE_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (_) {
    return {};
  }
}

function writePhotoMap(value) {
  try {
    const serialized = JSON.stringify(value);
    if (serialized.length > MAX_PHOTO_STORAGE_CHARS) return false;
    localStorage.setItem(CAT_PHOTO_STORAGE_KEY, serialized);
    return true;
  } catch (_) {
    return false;
  }
}

function readStateMap() {
  try {
    const value = JSON.parse(localStorage.getItem(CAT_STATE_STORAGE_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (_) {
    return {};
  }
}

function writeStateMap(value) {
  try {
    localStorage.setItem(CAT_STATE_STORAGE_KEY, JSON.stringify(value));
    return true;
  } catch (_) {
    return false;
  }
}

function makeEmptyPhoto(documentRef) {
  const empty = documentRef.createElement('div');
  empty.className = 'cat-photo-empty';
  const svg = documentRef.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'cat-photo-empty-illustration');
  svg.setAttribute('viewBox', '0 0 160 120');
  svg.setAttribute('width', '120');
  svg.setAttribute('height', '90');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const addSvgElement = (tagName, attributes) => {
    const element = documentRef.createElementNS('http://www.w3.org/2000/svg', tagName);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    svg.appendChild(element);
  };

  addSvgElement('path', {
    d: 'M108 96 C132 89 139 99 130 107 C126 111 119 109 116 105',
    fill: 'none', stroke: '#8e5d72', 'stroke-width': '4', 'stroke-linecap': 'round',
  });
  addSvgElement('ellipse', {
    cx: '80', cy: '88', rx: '30', ry: '25', fill: '#ead9df', stroke: '#8e5d72', 'stroke-width': '3',
  });
  addSvgElement('ellipse', {
    cx: '65', cy: '108', rx: '11', ry: '5', fill: '#f7edf0', stroke: '#8e5d72', 'stroke-width': '2',
  });
  addSvgElement('ellipse', {
    cx: '95', cy: '108', rx: '11', ry: '5', fill: '#f7edf0', stroke: '#8e5d72', 'stroke-width': '2',
  });
  addSvgElement('path', {
    d: 'M48 75 C45 67 44 54 41 35 C40 29 44 28 49 32 L66 49 C75 45 85 45 94 49 L111 32 C116 28 120 29 119 35 C116 54 115 67 112 75 C109 87 98 93 80 93 C62 93 51 87 48 75 Z',
    fill: '#ead9df', stroke: '#8e5d72', 'stroke-width': '3', 'stroke-linejoin': 'round',
  });
  addSvgElement('path', {
    d: 'M49 39 C53 43 56 47 60 52 M111 39 C107 43 104 47 100 52',
    fill: 'none', stroke: '#c789a4', 'stroke-width': '3', 'stroke-linecap': 'round',
  });
  addSvgElement('ellipse', { cx: '67', cy: '66', rx: '2.5', ry: '3', fill: '#604454' });
  addSvgElement('ellipse', { cx: '93', cy: '66', rx: '2.5', ry: '3', fill: '#604454' });
  addSvgElement('path', {
    d: 'M76 74 Q80 71 84 74 Q80 80 76 74 Z',
    fill: '#c47791', stroke: '#8e5d72', 'stroke-width': '1',
  });
  addSvgElement('path', {
    d: 'M80 79 C80 84 75 85 72 86 M80 79 C80 84 85 85 88 86',
    fill: 'none', stroke: '#8e5d72', 'stroke-width': '2', 'stroke-linecap': 'round',
  });
  addSvgElement('path', {
    d: 'M61 76 C55 74 51 74 47 74 M61 81 C55 82 51 83 47 85 M99 76 C105 74 109 74 113 74 M99 81 C105 82 109 83 113 85',
    fill: 'none', stroke: '#a7798d', 'stroke-width': '1.5', 'stroke-linecap': 'round',
  });

  const label = documentRef.createElement('span');
  label.textContent = 'Adicionar foto';
  empty.append(svg, label);
  return empty;
}

function updatePhotoFrame(frame, profile, dataUrl) {
  frame.replaceChildren();
  if (dataUrl) {
    const image = document.createElement('img');
    image.className = 'cat-photo-image';
    image.src = dataUrl;
    image.alt = `Foto de ${profile.name}`;
    image.loading = 'lazy';
    image.decoding = 'async';
    frame.appendChild(image);
  } else {
    frame.appendChild(makeEmptyPhoto(document));
  }
}

function makePhotoInput(profile, frame, status, photos) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/jpeg,image/png,image/webp,image/gif';
  input.className = 'cat-photo-input';
  input.id = `cat-photo-input-${profile.id}`;
  input.setAttribute('aria-label', `Escolher foto de ${profile.name}`);
  input.addEventListener?.('change', () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      status.textContent = 'Escolha um arquivo de imagem.';
      input.value = '';
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      status.textContent = 'Essa foto é grande demais. Escolha uma imagem de até 3 MB.';
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl.startsWith('data:image/')) {
        status.textContent = 'Não consegui preparar essa foto.';
        return;
      }
      const previousPhoto = photos[profile.id];
      photos[profile.id] = dataUrl;
      if (!writePhotoMap(photos)) {
        if (previousPhoto) photos[profile.id] = previousPhoto;
        else delete photos[profile.id];
        status.textContent = 'Essa foto ultrapassa o espaço local disponível. Escolha uma imagem menor.';
        return;
      }
      updatePhotoFrame(frame, profile, dataUrl);
      status.textContent = `Foto de ${profile.name} guardada neste aparelho.`;
    };
    reader.onerror = () => { status.textContent = 'Não consegui ler essa foto.'; };
    reader.readAsDataURL(file);
  });
  return input;
}

function makeCard(profile, photos, catStates) {
  const card = document.createElement('article');
  card.className = 'cat-photo-card';
  card.dataset.catId = profile.id;

  const frame = document.createElement('div');
  frame.className = 'cat-photo-frame';
  frame.setAttribute('role', 'group');
  frame.setAttribute('aria-label', `Foto de ${profile.name}`);
  updatePhotoFrame(frame, profile, photos[profile.id]);

  const status = document.createElement('p');
  status.className = 'cat-photo-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = photos[profile.id] ? 'Foto guardada neste aparelho.' : 'Ainda sem foto';

  const input = makePhotoInput(profile, frame, status, photos);
  const choose = document.createElement('label');
  choose.className = 'cat-photo-choose';
  choose.htmlFor = input.id;
  choose.textContent = photos[profile.id] ? 'Trocar foto' : 'Colocar foto';

  const name = document.createElement('h3');
  name.className = 'cat-photo-name';
  name.textContent = profile.name;

  const state = CAT_STATES[catStates[profile.id]] ? catStates[profile.id] : 'curioso';
  card.dataset.catState = state;
  const stateStatus = document.createElement('p');
  stateStatus.className = 'cat-state-status';
  stateStatus.textContent = `Estado: ${CAT_STATES[state]}`;
  stateStatus.setAttribute('role', 'status');
  stateStatus.setAttribute('aria-live', 'polite');

  const stateGroup = document.createElement('div');
  stateGroup.className = 'cat-state-controls';
  stateGroup.setAttribute('role', 'group');
  stateGroup.setAttribute('aria-label', `Estado de ${profile.name}`);
  for (const [stateId, label] of Object.entries(CAT_STATES)) {
    const stateButton = document.createElement('button');
    stateButton.type = 'button';
    stateButton.className = 'cat-state-button';
    stateButton.dataset.catState = stateId;
    stateButton.textContent = label;
    stateButton.setAttribute('aria-pressed', String(stateId === state));
    stateButton.addEventListener?.('click', () => {
      catStates[profile.id] = stateId;
      if (!writeStateMap(catStates)) return;
      card.dataset.catState = stateId;
      stateStatus.textContent = `Estado: ${label}`;
      stateGroup.querySelectorAll('button').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.catState === stateId));
      });
    });
    stateGroup.appendChild(stateButton);
  }

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'cat-photo-remove';
  remove.textContent = 'Remover foto';
  remove.hidden = !photos[profile.id];
  remove.addEventListener?.('click', () => {
    delete photos[profile.id];
    writePhotoMap(photos);
    updatePhotoFrame(frame, profile, '');
    choose.textContent = 'Colocar foto';
    status.textContent = 'Ainda sem foto';
    remove.hidden = true;
  });

  card.append(frame, name, input, choose, status, remove, stateStatus, stateGroup);
  return card;
}

export function initCatGallery() {
  const root = document.getElementById('sec-gatinhos');
  const grid = root?.querySelector('[data-cat-gallery]');
  if (!root || !grid || root.dataset.galleryReady === 'true') return;
  root.dataset.galleryReady = 'true';
  const photos = readPhotoMap();
  const catStates = readStateMap();
  const fragment = document.createDocumentFragment();
  for (const profile of CAT_PROFILES) fragment.appendChild(makeCard(profile, photos, catStates));
  grid.replaceChildren(fragment);
  root.setAttribute('aria-busy', 'false');
}
