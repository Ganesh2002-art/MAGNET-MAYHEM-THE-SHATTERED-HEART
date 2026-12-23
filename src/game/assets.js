/**
 * Asset paths referencing the attached original artwork directly in /public/assets/aistudio/.
 * Keeping world props & background art decoupled from collision geometry.
 */
export const WORLD_ASSETS = Object.freeze({
  backdrop: './assets/aistudio/magnetic_planet_backdrop_1797903580079_cdac5daf.jpg',
  craterFloor: './assets/aistudio/magnetic_crater_floor_1797903581632_a91e62eb.jpg',
  crystalRaw: './assets/aistudio/alien_crystal_cluster_1797903578648_ff76129f.jpg',
  floraRaw: './assets/aistudio/alien_flora_cluster_1797903581760_72d79a4b.jpg',
});

/**
 * Flood-fills pure dark exterior background pixels from the outer edges of an isolated
 * painted prop image and converts them to soft feathered transparency, keeping dark
 * mossy shadows inside the prop silhouette completely opaque.
 */
export function buildKeyedPropCanvas(imageEl, threshold = 22, feather = 28) {
  const w = imageEl.naturalWidth || imageEl.width;
  const h = imageEl.naturalHeight || imageEl.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imageEl, 0, 0, w, h);

  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgLike = (idx) => {
    const p = idx * 4;
    const lum = Math.max(data[p], data[p + 1], data[p + 2]);
    return lum <= threshold + feather;
  };

  for (let x = 0; x < w; x++) {
    const top = x;
    const bot = (h - 1) * w + x;
    if (!visited[top] && isBgLike(top)) { visited[top] = 1; queue[tail++] = top; }
    if (!visited[bot] && isBgLike(bot)) { visited[bot] = 1; queue[tail++] = bot; }
  }
  for (let y = 0; y < h; y++) {
    const left = y * w;
    const right = y * w + (w - 1);
    if (!visited[left] && isBgLike(left)) { visited[left] = 1; queue[tail++] = left; }
    if (!visited[right] && isBgLike(right)) { visited[right] = 1; queue[tail++] = right; }
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    const p = idx * 4;
    const lum = Math.max(data[p], data[p + 1], data[p + 2]);

    if (lum <= threshold) {
      data[p + 3] = 0;
    } else {
      const a = Math.min(1, Math.max(0, (lum - threshold) / feather));
      data[p + 3] = Math.round(data[p + 3] * a * a);
    }

    if (lum <= threshold + 16) {
      if (x > 0 && !visited[idx - 1] && isBgLike(idx - 1)) { visited[idx - 1] = 1; queue[tail++] = idx - 1; }
      if (x + 1 < w && !visited[idx + 1] && isBgLike(idx + 1)) { visited[idx + 1] = 1; queue[tail++] = idx + 1; }
      if (y > 0 && !visited[idx - w] && isBgLike(idx - w)) { visited[idx - w] = 1; queue[tail++] = idx - w; }
      if (y + 1 < h && !visited[idx + w] && isBgLike(idx + w)) { visited[idx + w] = 1; queue[tail++] = idx + w; }
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Generates an act-specific color-graded offscreen version of the attached backdrop
 * so each of the 4 acts has a distinct rich painted mood while preserving artistic unity.
 */
export function buildTintedBackdropCanvas(imageEl, grade) {
  const w = 960;
  const h = 540;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Cover-fit image
  const iw = imageEl.naturalWidth || imageEl.width;
  const ih = imageEl.naturalHeight || imageEl.height;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) * 0.5;
  const sy = (ih - sh) * 0.45;
  ctx.drawImage(imageEl, sx, sy, sw, sh, 0, 0, w, h);

  // Atmospheric multiply/color grade overlay
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = grade.multiply;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // Top-to-bottom sky mist tint
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, grade.skyTop);
  sky.addColorStop(0.52, grade.skyMid);
  sky.addColorStop(1, grade.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  return canvas;
}
