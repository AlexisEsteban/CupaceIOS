const basePicker = document.querySelector('#basePicker');
const stickerPicker = document.querySelector('#stickerPicker');
const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const stage = document.querySelector('#stage');
const stickerLayer = document.querySelector('#stickerLayer');
const topText = document.querySelector('#topText');
const bottomText = document.querySelector('#bottomText');
const saveButton = document.querySelector('#saveButton');
const shareButton = document.querySelector('#shareButton');
const clearButton = document.querySelector('#clearButton');
const status = document.querySelector('#imageStatus');
const stickerTools = document.querySelector('#stickerTools');
const stickerSize = document.querySelector('#stickerSize');
const sizeValue = document.querySelector('#sizeValue');
let baseImage = null;
let stickerImage = null;
let stickerNode = null;
let stickerPosition = { x: 50, y: 50 };
let objectUrls = [];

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
    stickerImage = await loadImage(file);
    stickerNode?.remove();
    stickerNode = document.createElement('img');
    stickerNode.className = 'sticker';
    stickerNode.alt = 'Recorte movible';
    stickerNode.src = stickerImage.src;
    stickerNode.style.width = `${stickerSize.value}%`;
    stickerLayer.append(stickerNode);
    stickerTools.hidden = false;
    positionSticker();
    enableDrag(stickerNode);
    draw();
  } catch { status.textContent = 'No se pudo abrir el recorte'; }
});

function positionSticker() {
  if (!stickerNode) return;
  stickerNode.style.left = `${stickerPosition.x}%`;
  stickerNode.style.top = `${stickerPosition.y}%`;
}

function syncStickerLayer() {
  if (canvas.hidden) return;
  const stageRect = stage.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  stickerLayer.style.left = `${canvasRect.left - stageRect.left}px`;
  stickerLayer.style.top = `${canvasRect.top - stageRect.top}px`;
  stickerLayer.style.width = `${canvasRect.width}px`;
  stickerLayer.style.height = `${canvasRect.height}px`;
}

function enableDrag(element) {
  let pointerId = null;
  let startX = 0, startY = 0, originX = 0, originY = 0;
  element.addEventListener('pointerdown', event => {
    event.preventDefault();
    pointerId = event.pointerId;
    element.setPointerCapture(pointerId);
    startX = event.clientX;
    startY = event.clientY;
    originX = stickerPosition.x;
    originY = stickerPosition.y;
  });
  element.addEventListener('pointermove', event => {
    if (event.pointerId !== pointerId) return;
    const rect = stickerLayer.getBoundingClientRect();
    stickerPosition.x = Math.max(0, Math.min(100, originX + (event.clientX - startX) / rect.width * 100));
    stickerPosition.y = Math.max(0, Math.min(100, originY + (event.clientY - startY) / rect.height * 100));
    positionSticker();
  });
  element.addEventListener('pointerup', event => {
    if (event.pointerId === pointerId) { pointerId = null; draw(); }
  });
}

stickerSize.addEventListener('input', () => {
  sizeValue.textContent = `${stickerSize.value}%`;
  if (stickerNode) stickerNode.style.width = `${stickerSize.value}%`;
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
  if (stickerImage) {
    const side = canvas.width * Number(stickerSize.value) / 100;
    const aspect = stickerImage.naturalHeight / stickerImage.naturalWidth;
    const width = side;
    const height = side * aspect;
    const x = canvas.width * stickerPosition.x / 100 - width / 2;
    const y = canvas.height * stickerPosition.y / 100 - height / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.28)';
    ctx.shadowBlur = canvas.width * .012;
    ctx.shadowOffsetY = canvas.width * .005;
    ctx.drawImage(stickerImage, x, y, width, height);
    ctx.restore();
  }
  drawCaption(topText.value, 'top');
  drawCaption(bottomText.value, 'bottom');
  requestAnimationFrame(syncStickerLayer);
}

window.addEventListener('resize', syncStickerLayer);

function drawCaption(text, placement) {
  const clean = text.trim().toLocaleUpperCase('es');
  if (!clean) return;
  const padding = canvas.width * .055;
  const maxWidth = canvas.width - padding * 2;
  let fontSize = Math.max(canvas.width * .075, 24);
  ctx.textAlign = 'center';
  ctx.textBaseline = placement === 'top' ? 'top' : 'bottom';
  ctx.lineJoin = 'round';
  ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
  while (ctx.measureText(clean).width > maxWidth && fontSize > 14) {
    fontSize -= 2;
    ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
  }
  ctx.lineWidth = Math.max(3, fontSize * .12);
  ctx.strokeStyle = '#111';
  ctx.fillStyle = '#fff';
  const y = placement === 'top' ? padding * .75 : canvas.height - padding * .75;
  ctx.strokeText(clean, canvas.width / 2, y, maxWidth);
  ctx.fillText(clean, canvas.width / 2, y, maxWidth);
}

topText.addEventListener('input', draw);
bottomText.addEventListener('input', draw);

function exportBlob() {
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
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
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
