const basePicker = document.querySelector('#basePicker');
const stickerPicker = document.querySelector('#stickerPicker');
const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const stage = document.querySelector('#stage');
const stickerLayer = document.querySelector('#stickerLayer');
const textLayer = document.querySelector('#textLayer');
const topText = document.querySelector('#topText');
const bottomText = document.querySelector('#bottomText');
const textTarget = document.querySelector('#textTarget');
const textFont = document.querySelector('#textFont');
const textDesign = document.querySelector('#textDesign');
const textColor = document.querySelector('#textColor');
const textSize = document.querySelector('#textSize');
const textSizeValue = document.querySelector('#textSizeValue');
const saveButton = document.querySelector('#saveButton');
const shareButton = document.querySelector('#shareButton');
const clearButton = document.querySelector('#clearButton');
const status = document.querySelector('#imageStatus');
const stickerTools = document.querySelector('#stickerTools');
const stickerSize = document.querySelector('#stickerSize');
const sizeValue = document.querySelector('#sizeValue');
const cropModal = document.querySelector('#cropModal');
const cropIntro = document.querySelector('.crop-intro');
const cropPreview = document.querySelector('#cropPreview');
const cropViewport = document.querySelector('#cropViewport');
const cropOverlay = document.querySelector('#cropOverlay');
const cropBox = document.querySelector('#cropBox');
const lassoCanvas = document.querySelector('#lassoCanvas');
const cropSize = document.querySelector('#cropSize');
const cropSizeValue = document.querySelector('#cropSizeValue');
const cropSizeLabel = document.querySelector('.crop-size-label');
const cropStatus = document.querySelector('#cropStatus');
const detectFaceButton = document.querySelector('#detectFace');
let baseImage = null;
let stickerImage = null;
let stickerSourceImage = null;
let stickerNode = null;
let stickerPosition = { x: 50, y: 50 };
let stickerShape = 'square';
let cropShape = 'square';
let cropRect = null;
let cropPointer = null;
let lassoPointerId = null;
let lassoPath = [];
let activeTextKey = 'top';
const textFonts = {
  impact: { css: 'Impact, "Arial Black", sans-serif', canvas: 'Impact, "Arial Black", sans-serif', weight: 900 },
  heavy: { css: '"Arial Black", Arial, sans-serif', canvas: '"Arial Black", Arial, sans-serif', weight: 900 },
  serif: { css: 'Georgia, serif', canvas: 'Georgia, serif', weight: 700 },
  typewriter: { css: '"Courier New", monospace', canvas: '"Courier New", monospace', weight: 700 },
  rounded: { css: '"Trebuchet MS", Arial, sans-serif', canvas: '"Trebuchet MS", Arial, sans-serif', weight: 800 },
};
const textSettings = {
  top: { x: 50, y: 12, font: 'impact', design: 'outline', color: '#ffffff', size: 100 },
  bottom: { x: 50, y: 88, font: 'impact', design: 'outline', color: '#ffffff', size: 100 },
};
let objectUrls = [];
const textNodes = {
  top: createTextNode('top'),
  bottom: createTextNode('bottom'),
};

function createTextNode(key) {
  const node = document.createElement('div');
  node.className = 'meme-text';
  node.dataset.textKey = key;
  node.hidden = true;
  node.setAttribute('role', 'button');
  node.tabIndex = 0;
  node.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight');
  node.setAttribute('aria-label', key === 'top' ? 'Mover texto de arriba' : 'Mover texto de abajo');
  textLayer.append(node);
  enableTextDrag(node, key);
  return node;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    objectUrls.push(url);
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

function updateTextControls() {
  const settings = textSettings[activeTextKey];
  textTarget.value = activeTextKey;
  textFont.value = settings.font;
  textDesign.value = settings.design;
  textColor.value = settings.color;
  textSize.value = String(settings.size);
  textSizeValue.textContent = `${settings.size}%`;
  document.querySelectorAll('.color-swatch').forEach(button => {
    button.classList.toggle('selected', button.dataset.color.toLowerCase() === settings.color.toLowerCase());
  });
  updateTextOverlay();
}

function updateTextOverlay() {
  for (const key of ['top', 'bottom']) {
    const node = textNodes[key];
    const input = key === 'top' ? topText : bottomText;
    const settings = textSettings[key];
    const content = input.value.trim().toLocaleUpperCase('es');
    node.hidden = !baseImage || !content;
    node.textContent = content;
    node.className = `meme-text ${settings.design}${key === activeTextKey ? ' active' : ''}`;
    node.style.left = `${settings.x}%`;
    node.style.top = `${settings.y}%`;
    node.style.fontFamily = textFonts[settings.font].css;
    node.style.fontWeight = textFonts[settings.font].weight;
    node.style.color = settings.color;
    node.style.setProperty('--text-color', settings.color);
    const layerWidth = textLayer.getBoundingClientRect().width;
    node.style.fontSize = `${Math.max(15, layerWidth * 0.075 * settings.size / 100)}px`;
    node.style.webkitTextStroke = settings.design === 'outline' ? '1.8px #151515' : '0';
    node.style.paintOrder = 'stroke fill';
    node.style.textShadow = settings.design === 'shadow'
      ? '2px 3px 3px #000b'
      : settings.design === 'neon'
        ? `0 0 5px ${settings.color}, 0 0 15px ${settings.color}`
        : settings.design === 'outline' ? '2px 2px 0 #151515' : 'none';
  }
}

function setActiveText(key) {
  activeTextKey = key;
  updateTextControls();
}

function applyTextControlChanges() {
  const settings = textSettings[activeTextKey];
  settings.font = textFont.value;
  settings.design = textDesign.value;
  settings.color = textColor.value;
  settings.size = Number(textSize.value);
  textSizeValue.textContent = `${settings.size}%`;
  updateTextControls();
  draw();
}

textTarget.addEventListener('change', () => setActiveText(textTarget.value));
textFont.addEventListener('change', applyTextControlChanges);
textDesign.addEventListener('change', applyTextControlChanges);
textColor.addEventListener('input', () => {
  textSettings[activeTextKey].color = textColor.value;
  updateTextControls();
  draw();
});
textSize.addEventListener('input', () => {
  textSettings[activeTextKey].size = Number(textSize.value);
  textSizeValue.textContent = `${textSize.value}%`;
  updateTextControls();
  draw();
});
document.querySelectorAll('.color-swatch').forEach(button => {
  button.addEventListener('click', () => {
    textColor.value = button.dataset.color;
    textSettings[activeTextKey].color = button.dataset.color;
    updateTextControls();
    draw();
  });
});
document.querySelector('#centerText').addEventListener('click', () => {
  textSettings[activeTextKey].x = 50;
  textSettings[activeTextKey].y = activeTextKey === 'top' ? 12 : 88;
  updateTextOverlay();
  draw();
});

topText.addEventListener('focus', () => setActiveText('top'));
bottomText.addEventListener('focus', () => setActiveText('bottom'));
topText.addEventListener('input', () => { setActiveText('top'); draw(); });
bottomText.addEventListener('input', () => { setActiveText('bottom'); draw(); });

function enableTextDrag(node, key) {
  let pointer = null;
  node.addEventListener('pointerdown', event => {
    if (node.hidden) return;
    event.preventDefault();
    setActiveText(key);
    pointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: textSettings[key].x,
      y: textSettings[key].y,
    };
    node.setPointerCapture(event.pointerId);
  });
  node.addEventListener('pointermove', event => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const rect = textLayer.getBoundingClientRect();
    textSettings[key].x = Math.max(5, Math.min(95, pointer.x + (event.clientX - pointer.startX) / rect.width * 100));
    textSettings[key].y = Math.max(5, Math.min(95, pointer.y + (event.clientY - pointer.startY) / rect.height * 100));
    updateTextOverlay();
  });
  node.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    pointer = null;
    draw();
  });
  node.addEventListener('pointercancel', () => {
    if (!pointer) return;
    pointer = null;
    draw();
  });
  node.addEventListener('keydown', event => {
    const moves = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setActiveText(key);
    const step = event.shiftKey ? 5 : 1;
    textSettings[key].x = Math.max(5, Math.min(95, textSettings[key].x + move[0] * step));
    textSettings[key].y = Math.max(5, Math.min(95, textSettings[key].y + move[1] * step));
    updateTextOverlay();
    draw();
  });
}

basePicker.addEventListener('change', async () => {
  const file = basePicker.files?.[0];
  if (!file) return;
  try {
    baseImage = await loadImage(file);
    stage.classList.remove('empty');
    stage.querySelector('.empty-state').hidden = true;
    canvas.hidden = false;
    status.textContent = 'Foto lista';
    saveButton.disabled = false;
    shareButton.disabled = false;
    clearButton.disabled = false;
    draw();
  } catch { status.textContent = 'No se pudo abrir la foto'; }
});

stickerPicker.addEventListener('change', async () => {
  const file = stickerPicker.files?.[0];
  if (!file) return;
  try {
    stickerSourceImage = await loadImage(file);
    openCropEditor(stickerSourceImage);
  } catch { status.textContent = 'No se pudo abrir el recorte'; }
});

function openCropEditor(image) {
  cropPreview.src = image.src;
  cropRect = createDefaultCrop(image);
  lassoPath = [];
  cropShape = 'square';
  setCropShape('square');
  cropSize.value = '60';
  cropSizeValue.textContent = '60%';
  cropStatus.textContent = 'El recorte se prepara en este dispositivo.';
  cropModal.hidden = false;
  document.body.classList.add('crop-open');
  requestAnimationFrame(syncCropBox);
}

function createDefaultCrop(image) {
  const size = Math.min(image.naturalWidth, image.naturalHeight) * 0.6;
  return {
    x: (image.naturalWidth - size) / 2,
    y: (image.naturalHeight - size) / 2,
    size,
  };
}

function syncCropBox() {
  if (!stickerSourceImage || cropModal.hidden || !stickerSourceImage.naturalWidth) return;
  const imageRect = cropPreview.getBoundingClientRect();
  const viewportRect = cropViewport.getBoundingClientRect();
  if (!imageRect.width || !imageRect.height) return;
  cropOverlay.style.left = `${imageRect.left - viewportRect.left}px`;
  cropOverlay.style.top = `${imageRect.top - viewportRect.top}px`;
  cropOverlay.style.width = `${imageRect.width}px`;
  cropOverlay.style.height = `${imageRect.height}px`;
  const pixelRatio = Math.max(1, window.devicePixelRatio || 1);
  const lassoWidth = Math.round(imageRect.width * pixelRatio);
  const lassoHeight = Math.round(imageRect.height * pixelRatio);
  if (lassoCanvas.width !== lassoWidth) lassoCanvas.width = lassoWidth;
  if (lassoCanvas.height !== lassoHeight) lassoCanvas.height = lassoHeight;
  cropBox.style.left = `${cropRect.x / stickerSourceImage.naturalWidth * 100}%`;
  cropBox.style.top = `${cropRect.y / stickerSourceImage.naturalHeight * 100}%`;
  cropBox.style.width = `${cropRect.size / stickerSourceImage.naturalWidth * 100}%`;
  cropBox.style.height = `${cropRect.size / stickerSourceImage.naturalHeight * 100}%`;
  cropBox.classList.toggle('circle', cropShape === 'circle');
  cropBox.hidden = cropShape === 'manual';
  lassoCanvas.hidden = cropShape !== 'manual';
  if (cropShape === 'manual' && lassoPath.length > 1) drawLasso(lassoPointerId === null);
}

function clampCropRect() {
  const maxSize = Math.min(stickerSourceImage.naturalWidth, stickerSourceImage.naturalHeight);
  cropRect.size = Math.max(1, Math.min(maxSize, cropRect.size));
  cropRect.x = Math.max(0, Math.min(stickerSourceImage.naturalWidth - cropRect.size, cropRect.x));
  cropRect.y = Math.max(0, Math.min(stickerSourceImage.naturalHeight - cropRect.size, cropRect.y));
  syncCropBox();
}

cropPreview.addEventListener('load', syncCropBox);
window.addEventListener('resize', syncCropBox);

cropBox.addEventListener('pointerdown', event => {
  if (!stickerSourceImage) return;
  event.preventDefault();
  const imageRect = cropPreview.getBoundingClientRect();
  cropPointer = {
    id: event.pointerId,
    mode: event.target.closest('.crop-handle') ? 'resize' : 'move',
    startX: event.clientX,
    startY: event.clientY,
    x: cropRect.x,
    y: cropRect.y,
    size: cropRect.size,
    scaleX: stickerSourceImage.naturalWidth / imageRect.width,
    scaleY: stickerSourceImage.naturalHeight / imageRect.height,
  };
  cropBox.setPointerCapture(event.pointerId);
});

cropBox.addEventListener('pointermove', event => {
  if (!cropPointer || event.pointerId !== cropPointer.id) return;
  const dx = (event.clientX - cropPointer.startX) * cropPointer.scaleX;
  const dy = (event.clientY - cropPointer.startY) * cropPointer.scaleY;
  if (cropPointer.mode === 'resize') {
    const delta = (dx + dy) / 2;
    const maxSize = Math.min(stickerSourceImage.naturalWidth, stickerSourceImage.naturalHeight);
    const nextSize = Math.max(maxSize * 0.22, Math.min(maxSize, cropPointer.size + delta));
    const centerX = cropPointer.x + cropPointer.size / 2;
    const centerY = cropPointer.y + cropPointer.size / 2;
    cropRect.size = nextSize;
    cropRect.x = centerX - nextSize / 2;
    cropRect.y = centerY - nextSize / 2;
    updateCropSizeControl();
  } else {
    cropRect.x = cropPointer.x + dx;
    cropRect.y = cropPointer.y + dy;
  }
  clampCropRect();
});

cropBox.addEventListener('pointerup', event => {
  if (cropPointer?.id === event.pointerId) cropPointer = null;
});
cropBox.addEventListener('pointercancel', () => { cropPointer = null; });

function updateCropSizeControl() {
  const minDimension = Math.min(stickerSourceImage.naturalWidth, stickerSourceImage.naturalHeight);
  const percent = Math.round(cropRect.size / minDimension * 100);
  cropSize.value = String(percent);
  cropSizeValue.textContent = `${percent}%`;
}

function getLassoPoint(event) {
  const rect = lassoCanvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(stickerSourceImage.naturalWidth,
      (event.clientX - rect.left) / rect.width * stickerSourceImage.naturalWidth)),
    y: Math.max(0, Math.min(stickerSourceImage.naturalHeight,
      (event.clientY - rect.top) / rect.height * stickerSourceImage.naturalHeight)),
  };
}

function drawLasso(closePath = false) {
  const context = lassoCanvas.getContext('2d');
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, lassoCanvas.width, lassoCanvas.height);
  if (lassoPath.length < 2) return;
  const imageRect = cropPreview.getBoundingClientRect();
  context.setTransform(
    lassoCanvas.width / stickerSourceImage.naturalWidth, 0,
    0, lassoCanvas.height / stickerSourceImage.naturalHeight, 0, 0,
  );
  context.lineWidth = Math.max(2, stickerSourceImage.naturalWidth / imageRect.width * 2.5);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.strokeStyle = '#f07655';
  context.fillStyle = 'rgba(240,118,85,.18)';
  if (closePath) {
    context.save();
    context.fillStyle = 'rgba(0,0,0,.48)';
    context.beginPath();
    context.rect(0, 0, stickerSourceImage.naturalWidth, stickerSourceImage.naturalHeight);
    context.moveTo(lassoPath[0].x, lassoPath[0].y);
    for (let index = 1; index < lassoPath.length; index++) {
      context.lineTo(lassoPath[index].x, lassoPath[index].y);
    }
    context.closePath();
    context.fill('evenodd');
    context.restore();
  }
  context.beginPath();
  context.moveTo(lassoPath[0].x, lassoPath[0].y);
  for (let index = 1; index < lassoPath.length; index++) {
    context.lineTo(lassoPath[index].x, lassoPath[index].y);
  }
  if (closePath) {
    context.closePath();
    context.fill();
  }
  context.stroke();
}

lassoCanvas.addEventListener('pointerdown', event => {
  if (cropShape !== 'manual' || !stickerSourceImage) return;
  event.preventDefault();
  lassoPointerId = event.pointerId;
  lassoPath = [getLassoPoint(event)];
  lassoCanvas.setPointerCapture(event.pointerId);
  const context = lassoCanvas.getContext('2d');
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, lassoCanvas.width, lassoCanvas.height);
  cropStatus.textContent = 'Sigue el contorno con el dedo y suéltalo para cerrarlo.';
});

lassoCanvas.addEventListener('pointermove', event => {
  if (event.pointerId !== lassoPointerId) return;
  const point = getLassoPoint(event);
  const previous = lassoPath[lassoPath.length - 1];
  const context = lassoCanvas.getContext('2d');
  const imageRect = cropPreview.getBoundingClientRect();
  context.setTransform(
    lassoCanvas.width / stickerSourceImage.naturalWidth, 0,
    0, lassoCanvas.height / stickerSourceImage.naturalHeight, 0, 0,
  );
  context.lineWidth = Math.max(2, stickerSourceImage.naturalWidth / imageRect.width * 2.5);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.strokeStyle = '#f07655';
  context.beginPath();
  context.moveTo(previous.x, previous.y);
  context.lineTo(point.x, point.y);
  context.stroke();
  lassoPath.push(point);
});

lassoCanvas.addEventListener('pointerup', event => {
  if (event.pointerId !== lassoPointerId) return;
  lassoPath.push(getLassoPoint(event));
  lassoPointerId = null;
  drawLasso(true);
  cropStatus.textContent = lassoPath.length >= 3
    ? 'Contorno listo. Usa el recorte para conservar el interior.'
    : 'Traza un contorno más amplio alrededor de lo que quieres conservar.';
});

lassoCanvas.addEventListener('pointercancel', event => {
  if (event.pointerId !== lassoPointerId) return;
  lassoPointerId = null;
  lassoPath = [];
  const context = lassoCanvas.getContext('2d');
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, lassoCanvas.width, lassoCanvas.height);
});

cropSize.addEventListener('input', () => {
  if (!stickerSourceImage || !cropRect) return;
  const minDimension = Math.min(stickerSourceImage.naturalWidth, stickerSourceImage.naturalHeight);
  const centerX = cropRect.x + cropRect.size / 2;
  const centerY = cropRect.y + cropRect.size / 2;
  cropRect.size = minDimension * Number(cropSize.value) / 100;
  cropRect.x = centerX - cropRect.size / 2;
  cropRect.y = centerY - cropRect.size / 2;
  cropSizeValue.textContent = `${cropSize.value}%`;
  clampCropRect();
});

function setCropShape(shape) {
  cropShape = shape;
  document.querySelector('#squareShape').classList.toggle('active', shape === 'square');
  document.querySelector('#circleShape').classList.toggle('active', shape === 'circle');
  document.querySelector('#manualShape').classList.toggle('active', shape === 'manual');
  document.querySelector('#squareShape').setAttribute('aria-pressed', String(shape === 'square'));
  document.querySelector('#circleShape').setAttribute('aria-pressed', String(shape === 'circle'));
  document.querySelector('#manualShape').setAttribute('aria-pressed', String(shape === 'manual'));
  cropSizeLabel.hidden = shape === 'manual';
  cropSize.hidden = shape === 'manual';
  detectFaceButton.disabled = shape === 'manual';
  cropStatus.textContent = shape === 'manual'
    ? 'Traza con el dedo el contorno que quieres conservar.'
    : 'El recorte se prepara en este dispositivo.';
  cropIntro.textContent = shape === 'manual'
    ? 'Dibuja con el dedo alrededor de la forma que quieres conservar.'
    : 'Arrastra el marco sobre la parte que quieres conservar.';
  lassoPath = [];
  if (lassoCanvas.width && lassoCanvas.height) {
    const context = lassoCanvas.getContext('2d');
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, lassoCanvas.width, lassoCanvas.height);
  }
  syncCropBox();
}

document.querySelector('#squareShape').addEventListener('click', () => setCropShape('square'));
document.querySelector('#circleShape').addEventListener('click', () => setCropShape('circle'));
document.querySelector('#manualShape').addEventListener('click', () => setCropShape('manual'));

detectFaceButton.addEventListener('click', async () => {
  if (!stickerSourceImage) return;
  detectFaceButton.disabled = true;
  cropStatus.textContent = 'Cargando el detector de rostro…';
  try {
    const { detectFaceBounds } = await import('./face-detection.js');
    const detections = await detectFaceBounds(stickerSourceImage);
    if (!detections.length) {
      cropStatus.textContent = 'No encontré un rostro. Puedes mover y ajustar el marco manualmente.';
      return;
    }
    const best = detections
      .map(detection => ({
        ...detection,
        rank: detection.width * detection.height * (detection.score || 1),
      }))
      .sort((a, b) => b.rank - a.rank)[0];
    const minDimension = Math.min(stickerSourceImage.naturalWidth, stickerSourceImage.naturalHeight);
    const size = Math.max(
      minDimension * 0.22,
      Math.min(minDimension, Math.max(best.width, best.height) * 1.65),
    );
    const centerX = best.x + best.width / 2;
    const centerY = best.y + best.height / 2;
    cropRect = { x: centerX - size / 2, y: centerY - size / 2, size };
    clampCropRect();
    updateCropSizeControl();
    cropStatus.textContent = detections.length > 1
      ? `Encontré ${detections.length} rostros; seleccioné el más grande. Puedes ajustar el marco.`
      : 'Rostro detectado. Ajusta el marco si quieres y usa el recorte.';
  } catch {
    cropStatus.textContent = 'No pude cargar la detección automática. El recorte manual sigue disponible.';
  } finally {
    detectFaceButton.disabled = false;
  }
});

function closeCropEditor() {
  cropModal.hidden = true;
  document.body.classList.remove('crop-open');
  cropPreview.removeAttribute('src');
  stickerSourceImage = null;
  cropRect = null;
  cropPointer = null;
  lassoPointerId = null;
  stickerPicker.value = '';
}

document.querySelector('#closeCrop').addEventListener('click', closeCropEditor);
document.querySelector('#cancelCrop').addEventListener('click', closeCropEditor);
cropModal.addEventListener('click', event => {
  if (event.target === cropModal) closeCropEditor();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !cropModal.hidden) closeCropEditor();
});

document.querySelector('#applyCrop').addEventListener('click', async () => {
  if (!stickerSourceImage || !cropRect) return;
  if (cropShape === 'manual') {
    if (lassoPath.length < 3) {
      cropStatus.textContent = 'Dibuja con el dedo un contorno cerrado antes de aplicarlo.';
      return;
    }
    const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    for (const point of lassoPath) {
      bounds.left = Math.min(bounds.left, point.x);
      bounds.top = Math.min(bounds.top, point.y);
      bounds.right = Math.max(bounds.right, point.x);
      bounds.bottom = Math.max(bounds.bottom, point.y);
    }
    bounds.left = Math.max(0, Math.floor(bounds.left));
    bounds.top = Math.max(0, Math.floor(bounds.top));
    bounds.right = Math.min(stickerSourceImage.naturalWidth, Math.ceil(bounds.right));
    bounds.bottom = Math.min(stickerSourceImage.naturalHeight, Math.ceil(bounds.bottom));
    if (bounds.right - bounds.left < 8 || bounds.bottom - bounds.top < 8) {
      cropStatus.textContent = 'Dibuja un contorno más amplio para que se pueda recortar.';
      return;
    }
    const output = document.createElement('canvas');
    output.width = bounds.right - bounds.left;
    output.height = bounds.bottom - bounds.top;
    const outputContext = output.getContext('2d');
    outputContext.beginPath();
    outputContext.moveTo(lassoPath[0].x - bounds.left, lassoPath[0].y - bounds.top);
    for (let index = 1; index < lassoPath.length; index++) {
      outputContext.lineTo(lassoPath[index].x - bounds.left, lassoPath[index].y - bounds.top);
    }
    outputContext.closePath();
    outputContext.clip();
    outputContext.drawImage(stickerSourceImage, -bounds.left, -bounds.top);
    await finishCrop(output, 'manual');
    return;
  }
  const output = document.createElement('canvas');
  const side = Math.round(cropRect.size);
  output.width = side;
  output.height = side;
  const outputContext = output.getContext('2d');
  if (cropShape === 'circle') {
    outputContext.beginPath();
    outputContext.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2);
    outputContext.clip();
  }
  outputContext.drawImage(
    stickerSourceImage,
    cropRect.x, cropRect.y, cropRect.size, cropRect.size,
    0, 0, side, side,
  );
  await finishCrop(output, cropShape);
});

async function finishCrop(output, shape) {
  const cropped = new Image();
  cropped.src = output.toDataURL('image/png');
  await cropped.decode();
  stickerImage = cropped;
  stickerShape = shape;
  closeCropEditor();
  stickerNode?.remove();
  stickerNode = document.createElement('img');
  stickerNode.className = `sticker ${stickerShape}`;
  stickerNode.alt = 'Recorte movible';
  stickerNode.src = stickerImage.src;
  stickerNode.style.width = `${stickerSize.value}%`;
  stickerLayer.append(stickerNode);
  stickerTools.hidden = false;
  positionSticker();
  enableDrag(stickerNode);
  draw();
}

function positionSticker() {
  if (!stickerNode) return;
  stickerNode.style.left = `${stickerPosition.x}%`;
  stickerNode.style.top = `${stickerPosition.y}%`;
}

function syncStickerLayer() {
  if (canvas.hidden) return;
  const stageRect = stage.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  for (const layer of [stickerLayer, textLayer]) {
    layer.style.left = `${canvasRect.left - stageRect.left}px`;
    layer.style.top = `${canvasRect.top - stageRect.top}px`;
    layer.style.width = `${canvasRect.width}px`;
    layer.style.height = `${canvasRect.height}px`;
  }
  updateTextOverlay();
}

function enableDrag(element) {
  const pointers = new Map();
  let gesture = null;

  const beginGesture = () => {
    if (pointers.size >= 2) {
      const [first, second] = Array.from(pointers.values()).slice(0, 2);
      const dx = second.x - first.x;
      const dy = second.y - first.y;
      gesture = {
        mode: 'pinch',
        distance: Math.max(1, Math.hypot(dx, dy)),
        size: Number(stickerSize.value),
        midpointX: (first.x + second.x) / 2,
        midpointY: (first.y + second.y) / 2,
        x: stickerPosition.x,
        y: stickerPosition.y,
      };
      return;
    }
    const [pointer] = pointers.values();
    if (!pointer) {
      gesture = null;
      return;
    }
    gesture = {
      mode: 'drag',
      startX: pointer.x,
      startY: pointer.y,
      x: stickerPosition.x,
      y: stickerPosition.y,
    };
  };

  element.addEventListener('pointerdown', event => {
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    element.setPointerCapture(event.pointerId);
    beginGesture();
  });
  element.addEventListener('pointermove', event => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    const rect = stickerLayer.getBoundingClientRect();
    if (gesture?.mode === 'pinch' && pointers.size >= 2) {
      const [first, second] = Array.from(pointers.values()).slice(0, 2);
      const distance = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y));
      const midpointX = (first.x + second.x) / 2;
      const midpointY = (first.y + second.y) / 2;
      setStickerSize(gesture.size * distance / gesture.distance);
      stickerPosition.x = Math.max(0, Math.min(100, gesture.x + (midpointX - gesture.midpointX) / rect.width * 100));
      stickerPosition.y = Math.max(0, Math.min(100, gesture.y + (midpointY - gesture.midpointY) / rect.height * 100));
    } else if (gesture?.mode === 'drag' && pointers.size === 1) {
      stickerPosition.x = Math.max(0, Math.min(100, gesture.x + (event.clientX - gesture.startX) / rect.width * 100));
      stickerPosition.y = Math.max(0, Math.min(100, gesture.y + (event.clientY - gesture.startY) / rect.height * 100));
    }
    positionSticker();
  });
  const endPointer = event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    beginGesture();
    draw();
  };
  element.addEventListener('pointerup', endPointer);
  element.addEventListener('pointercancel', endPointer);
}

function setStickerSize(size) {
  const value = Math.max(Number(stickerSize.min), Math.min(Number(stickerSize.max), size));
  stickerSize.value = String(Math.round(value));
  sizeValue.textContent = `${stickerSize.value}%`;
  if (stickerNode) stickerNode.style.width = `${stickerSize.value}%`;
}

stickerSize.addEventListener('input', () => {
  setStickerSize(Number(stickerSize.value));
  draw();
});

document.querySelector('#removeSticker').addEventListener('click', () => {
  stickerImage = null;
  stickerNode?.remove();
  stickerNode = null;
  stickerTools.hidden = true;
  stickerPicker.value = '';
  draw();
});

function draw() {
  if (!baseImage) return;
  canvas.width = baseImage.naturalWidth;
  canvas.height = baseImage.naturalHeight;
  ctx.drawImage(baseImage, 0, 0);
  requestAnimationFrame(syncStickerLayer);
}

window.addEventListener('resize', syncStickerLayer);

function wrapCaption(text, maxWidth, context = ctx) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function drawSticker(context, width, height) {
  if (!stickerImage) return;
  const side = width * Number(stickerSize.value) / 100;
  const aspect = stickerImage.naturalHeight / stickerImage.naturalWidth;
  const stickerWidth = side;
  const stickerHeight = side * aspect;
  const x = width * stickerPosition.x / 100 - stickerWidth / 2;
  const y = height * stickerPosition.y / 100 - stickerHeight / 2;
  context.save();
  context.shadowColor = 'rgba(0,0,0,.28)';
  context.shadowBlur = width * .012;
  context.shadowOffsetY = width * .005;
  context.drawImage(stickerImage, x, y, stickerWidth, stickerHeight);
  context.restore();
}

function drawCaption(context, width, height, text, key) {
  const clean = text.trim().toLocaleUpperCase('es');
  if (!clean) return;
  const settings = textSettings[key];
  const maxWidth = width * .9;
  let fontSize = Math.max(24, width * .075 * settings.size / 100);
  let lines = [];
  const font = textFonts[settings.font];
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.font = `${font.weight} ${fontSize}px ${font.canvas}`;
  lines = wrapCaption(clean, maxWidth, context);
  while (lines.some(line => context.measureText(line).width > maxWidth) && fontSize > 14) {
    fontSize -= 2;
    context.font = `${font.weight} ${fontSize}px ${font.canvas}`;
    lines = wrapCaption(clean, maxWidth, context);
  }
  const lineHeight = fontSize * 1.1;
  const x = width * settings.x / 100;
  const centerY = height * settings.y / 100;
  const firstY = centerY - (lines.length - 1) * lineHeight / 2;
  const lineWidths = lines.map(line => context.measureText(line).width);
  const blockWidth = Math.max(...lineWidths, fontSize);
  const blockHeight = lines.length * lineHeight;

  if (settings.design === 'label') {
    const padX = fontSize * .3;
    const padY = fontSize * .18;
    context.save();
    context.fillStyle = 'rgba(18,18,18,.78)';
    roundedRect(context, x - blockWidth / 2 - padX, centerY - blockHeight / 2 - padY,
      blockWidth + padX * 2, blockHeight + padY * 2, fontSize * .18);
    context.fill();
    context.restore();
  }

  context.save();
  context.fillStyle = settings.color;
  context.strokeStyle = '#151515';
  context.lineWidth = Math.max(3, fontSize * .12);
  context.shadowColor = settings.design === 'neon' ? settings.color : '#000';
  context.shadowBlur = settings.design === 'neon' ? fontSize * .55 : settings.design === 'shadow' ? fontSize * .18 : 0;
  context.shadowOffsetX = settings.design === 'shadow' ? fontSize * .06 : 0;
  context.shadowOffsetY = settings.design === 'shadow' ? fontSize * .08 : 0;
  for (let index = 0; index < lines.length; index++) {
    const y = firstY + index * lineHeight;
    if (settings.design === 'outline') context.strokeText(lines[index], x, y, maxWidth);
    context.fillText(lines[index], x, y, maxWidth);
  }
  context.restore();
}

function exportBlob() {
  const output = document.createElement('canvas');
  output.width = canvas.width;
  output.height = canvas.height;
  const outputContext = output.getContext('2d');
  outputContext.drawImage(canvas, 0, 0);
  drawSticker(outputContext, output.width, output.height);
  drawCaption(outputContext, output.width, output.height, topText.value, 'top');
  drawCaption(outputContext, output.width, output.height, bottomText.value, 'bottom');
  return new Promise(resolve => output.toBlob(resolve, 'image/png'));
}

saveButton.addEventListener('click', async () => {
  if (!baseImage) return;
  const blob = await exportBlob();
  if (!blob) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'mi-meme.png';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

shareButton.addEventListener('click', async () => {
  if (!baseImage) return;
  const blob = await exportBlob();
  if (!blob) return;
  const file = new File([blob], 'mi-meme.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Mi meme' });
  } else {
    saveButton.click();
  }
});

clearButton.addEventListener('click', () => {
  if (!cropModal.hidden) closeCropEditor();
  baseImage = null;
  stickerImage = null;
  stickerNode?.remove();
  stickerNode = null;
  stickerTools.hidden = true;
  canvas.hidden = true;
  stage.classList.add('empty');
  stage.querySelector('.empty-state').hidden = false;
  topText.value = '';
  bottomText.value = '';
  basePicker.value = '';
  stickerPicker.value = '';
  status.textContent = 'Esperando foto';
  saveButton.disabled = true;
  shareButton.disabled = true;
  clearButton.disabled = true;
  updateTextOverlay();
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
