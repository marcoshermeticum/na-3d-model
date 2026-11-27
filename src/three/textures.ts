import * as THREE from 'three';

/**
 * Generates a linear brushed-metal roughness/bump texture via HTML5 2D Canvas.
 * Uses NoColorSpace because it drives roughness/bump rather than albedo.
 */
export function createBrushedMetalMap(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal micro-grain streaks
  for (let i = 0; i < 2400; i++) {
    const y = Math.random() * size;
    const x = Math.random() * size;
    const len = 30 + Math.random() * 140;
    const shade = 105 + Math.floor(Math.random() * 48);
    ctx.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, 0.14)`;
    ctx.lineWidth = 0.6 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo((x + len) % size, y);
    ctx.stroke();
  }

  // Soft radial sheen variation
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a subtle radial guilloche and engraved inscription texture
 * for the medallion backing disc (both front recess and reverse coin face).
 */
export function createMedallionFaceTexture(
  maxAnisotropy: number,
  bgColor: string,
  ringColor: string,
  textColor: string,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric radial shading
  const rad = ctx.createRadialGradient(cx, cy, size * 0.06, cx, cy, size * 0.49);
  rad.addColorStop(0, 'rgba(255, 255, 255, 0.09)');
  rad.addColorStop(0.55, 'rgba(255, 255, 255, 0.02)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  // Fine radial guilloche spokes
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = ringColor;
  ctx.globalAlpha = 0.14;
  ctx.lineWidth = 1.2;
  const spokes = 72;
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * size * 0.14, Math.sin(angle) * size * 0.14);
    ctx.lineTo(Math.cos(angle) * size * 0.44, Math.sin(angle) * size * 0.44);
    ctx.stroke();
  }
  ctx.restore();

  // Concentric hairline tracks
  ctx.save();
  ctx.strokeStyle = ringColor;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 2;
  [0.44, 0.365, 0.28].forEach((ratio) => {
    ctx.beginPath();
    ctx.arc(cx, cy, size * ratio, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // Subtle circular fellowship motto on the outer band
  const inscription =
    'NARCÓTICOS ANÔNIMOS  ·  BOA VONTADE  ·  UNIDADE  ·  SERVIÇO  ·  ';
  ctx.save();
  ctx.fillStyle = textColor;
  ctx.globalAlpha = 0.55;
  ctx.font = '600 22px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const radius = size * 0.402;
  const chars = inscription.split('');
  const step = (Math.PI * 2) / chars.length;
  for (let i = 0; i < chars.length; i++) {
    const theta = i * step - Math.PI / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(theta) * radius, cy + Math.sin(theta) * radius);
    ctx.rotate(theta + Math.PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a soft elliptical radial contact shadow texture so the emblem and
 * display cradle sit firmly grounded on the studio floor.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.48);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
  grad.addColorStop(0.35, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.1)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
