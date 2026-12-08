import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Geological cutaway soil strata (Shanghai Yangtze Delta alluvial soil)
 */
export function createSoilStrataTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);

  // Horizontal strata from top (0) to bottom (512)
  const layers = [
    { y: 0, h: 24, c1: '#3b3e45', c2: '#2d3036' },     // asphalt & concrete roadbed
    { y: 24, h: 42, c1: '#6e655b', c2: '#5a5249' },    // crushed gravel sub-base
    { y: 66, h: 98, c1: '#7d6347', c2: '#685038' },    // yellow-brown backfill & silty clay
    { y: 164, h: 118, c1: '#4d5457', c2: '#3f4649' },  // Shanghai grey-blue soft mucky clay
    { y: 282, h: 120, c1: '#383d42', c2: '#2c3136' },  // deep dark alluvial clay
    { y: 402, h: 110, c1: '#282c32', c2: '#1f2328' },  // dense sand-clay base
  ];

  layers.forEach((l) => {
    const grad = ctx.createLinearGradient(0, l.y, 0, l.y + l.h);
    grad.addColorStop(0, l.c1);
    grad.addColorStop(1, l.c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, l.y, 512, l.h);

    // Subtle wavy boundary line
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const wave = Math.sin(x * 0.04 + l.y) * 3.5;
      if (x === 0) ctx.moveTo(x, l.y + wave);
      else ctx.lineTo(x, l.y + wave);
    }
    ctx.stroke();
  });

  // Add organic grain, pebbles, and sedimentary streaks
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = y < 66 ? 1 + rand() * 3.2 : 0.8 + rand() * 2.2;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright
      ? `rgba(215, 200, 180, ${0.06 + rand() * 0.09})`
      : `rgba(12, 14, 18, ${0.12 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r * 0.85, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sedimentary horizontal streaks
  for (let i = 0; i < 65; i++) {
    const y = 30 + rand() * 470;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,235,205,0.04)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(0, y, 512, 1 + rand() * 3);
  }

  return toTexture(canvas, { repeatX: 1, repeatY: 1, srgb: true });
}

/**
 * Concrete diaphragm wall & tunnel concrete texture
 */
export function createConcreteTexture(tint = '#6d737a', joints = true) {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 512, 512);

  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 3200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const sz = 1 + rand() * 3;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.065)';
    ctx.fillRect(x, y, sz, sz);
  }

  if (joints) {
    ctx.strokeStyle = 'rgba(0,0,0,0.24)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let x = 0; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  }

  return toTexture(canvas, { repeatX: 2, repeatY: 2, srgb: true });
}

/**
 * Station glossy granite tile floor texture
 */
export function createStationFloorTexture({ warningStrip = false } = {}) {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#c8d2dc';
  ctx.fillRect(0, 0, 512, 512);

  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const shade = ((x + y) / step) % 2 === 0 ? '#cdd7e1' : '#c0cbd6';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  ctx.strokeStyle = 'rgba(70, 85, 100, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  if (warningStrip) {
    ctx.fillStyle = '#f2c12e';
    ctx.fillRect(0, 448, 512, 34);
    ctx.fillStyle = '#d4a317';
    for (let x = 8; x < 512; x += 16) {
      ctx.fillRect(x, 454, 6, 22);
    }
  }

  return toTexture(canvas, { repeatX: 3, repeatY: 2, srgb: true });
}

/**
 * Wet night asphalt texture + roughness map for the full 24x24 street deck
 * Covers X in [-12, +12], Z in [-12, +12]
 */
export function createStreetDeckTextures() {
  const size = 1024;
  const { canvas: colC, ctx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: rctx } = makeCanvas(size, size);

  // Map world (x, z) in [-12, 12] to canvas [0, 1024]
  const toPx = (v) => ((v + 12) / 24) * size;
  const toLen = (d) => (d / 24) * size;

  // Base sidewalk granite
  ctx.fillStyle = '#3c4048';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#b0b0b0';
  rctx.fillRect(0, 0, size, size);

  // Sidewalk tile grid
  ctx.strokeStyle = 'rgba(20,22,28,0.4)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= size; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Main Avenue along X: Z from +3.4 to +10.6 (width 7.2)
  // Cross Street along Z: X from +3.4 to +10.6 (width 7.2)
  const roadColor = '#1e2128';
  ctx.fillStyle = roadColor;
  ctx.fillRect(0, toPx(3.4), size, toLen(7.2));
  ctx.fillRect(toPx(3.4), 0, toLen(7.2), size);

  // Wet asphalt sheen (lower roughness on road)
  rctx.fillStyle = '#525252';
  rctx.fillRect(0, toPx(3.4), size, toLen(7.2));
  rctx.fillRect(toPx(3.4), 0, toLen(7.2), size);

  // Subtle puddle glossy patches on road
  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 48; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 18 + rand() * 48;
    const g = rctx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, 'rgba(24,24,24,0.65)');
    g.addColorStop(1, 'rgba(82,82,82,0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(px, py, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  // Asphalt micro-speckle
  for (let i = 0; i < 5000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Curb edges
  ctx.strokeStyle = '#6f7580';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, toPx(3.4), toPx(3.4), 1);
  ctx.strokeRect(toPx(10.6), toPx(3.4), size - toPx(10.6), 1);
  ctx.strokeRect(toPx(3.4), 0, 1, toPx(3.4));
  ctx.strokeRect(toPx(10.6), 0, 1, toPx(3.4));

  // Double yellow centerlines (stop before intersection box [3.4..10.6])
  ctx.fillStyle = '#e0a928';
  // Along X (Z = 7.0)
  const drawDoubleYellowH = (x1, x2) => {
    const px1 = toPx(x1);
    const w = toLen(x2 - x1);
    ctx.fillRect(px1, toPx(6.92), w, 3);
    ctx.fillRect(px1, toPx(7.06), w, 3);
  };
  drawDoubleYellowH(-12, 1.8);
  // Along Z (X = 7.0)
  const drawDoubleYellowV = (z1, z2) => {
    const pz1 = toPx(z1);
    const h = toLen(z2 - z1);
    ctx.fillRect(toPx(6.92), pz1, 3, h);
    ctx.fillRect(toPx(7.06), pz1, 3, h);
  };
  drawDoubleYellowV(-12, 1.8);

  // Dashed white lane dividers
  ctx.fillStyle = 'rgba(235, 240, 245, 0.82)';
  for (let x = -11.5; x < 1.5; x += 1.6) {
    ctx.fillRect(toPx(x), toPx(5.2), toLen(0.8), 2.5);
    ctx.fillRect(toPx(x), toPx(8.8), toLen(0.8), 2.5);
  }
  for (let z = -11.5; z < 1.5; z += 1.6) {
    ctx.fillRect(toPx(5.2), toPx(z), 2.5, toLen(0.8));
    ctx.fillRect(toPx(8.8), toPx(z), 2.5, toLen(0.8));
  }

  // Stop lines
  ctx.fillStyle = 'rgba(245, 248, 252, 0.9)';
  // West approach (eastbound traffic on Z = 7.0..10.4)
  ctx.fillRect(toPx(1.85), toPx(7.1), 5, toLen(3.3));
  // North approach (southbound traffic on X = 3.5..6.9)
  ctx.fillRect(toPx(3.5), toPx(1.85), toLen(3.4), 5);

  // Zebra crosswalks (West side of intersection & North side of intersection)
  ctx.fillStyle = 'rgba(242, 246, 250, 0.88)';
  for (let z = 3.7; z <= 10.2; z += 0.65) {
    ctx.fillRect(toPx(2.15), toPx(z), toLen(1.1), toLen(0.32));
  }
  for (let x = 3.7; x <= 10.2; x += 0.65) {
    ctx.fillRect(toPx(x), toPx(2.15), toLen(0.32), toLen(1.1));
  }

  // Yellow tactile paving along sidewalk near crosswalks
  ctx.fillStyle = '#d4a62a';
  ctx.fillRect(toPx(-11.8), toPx(2.95), toLen(14.5), toLen(0.24));
  ctx.fillRect(toPx(2.95), toPx(-11.8), toLen(0.24), toLen(14.5));

  return {
    map: toTexture(colC, { repeatX: 1, repeatY: 1, srgb: true }),
    roughnessMap: toTexture(roughC, { repeatX: 1, repeatY: 1, srgb: false }),
  };
}

/**
 * Glowing sign canvas texture (Shanghai neon signs, Metro signage, shop fascias)
 */
export function createSignTexture({
  width = 512,
  height = 160,
  bg = '#0c1220',
  border = null,
  text = '',
  subtext = '',
  color = '#ffffff',
  subColor = '#cfe4ff',
  fontSize = 68,
  subFontSize = 26,
  badge = null, // { text, bg, fg }
  lineBadges = [], // [{ text, bg, fg }]
  vertical = false,
}) {
  const { canvas, ctx } = makeCanvas(width, height);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, width - 10, height - 10);
  }

  if (vertical) {
    ctx.fillStyle = color;
    ctx.font = `800 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = [...text];
    const step = (height - 40) / Math.max(chars.length, 1);
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, width / 2, 24 + step * (idx + 0.5));
    });
    return toTexture(canvas, { srgb: true });
  }

  let leftPad = 24;
  if (badge) {
    const bw = height * 0.68;
    const bh = height * 0.68;
    const bx = 18;
    const by = (height - bh) / 2;
    ctx.fillStyle = badge.bg;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fill();
    ctx.fillStyle = badge.fg || '#fff';
    ctx.font = `900 ${Math.round(bh * 0.62)}px "Helvetica Neue", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge.text, bx + bw / 2, by + bh / 2 + 2);
    leftPad = bx + bw + 20;
  }

  ctx.textAlign = badge || lineBadges.length ? 'left' : 'center';
  const tx = badge || lineBadges.length ? leftPad : width / 2;

  ctx.fillStyle = color;
  ctx.font = `800 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, tx, subtext ? height * 0.4 : height * 0.52);

  if (subtext) {
    ctx.fillStyle = subColor;
    ctx.font = `600 ${subFontSize}px "Helvetica Neue", "PingFang SC", sans-serif`;
    ctx.fillText(subtext, tx, height * 0.74);
  }

  if (lineBadges.length) {
    let rx = width - 20;
    for (let i = lineBadges.length - 1; i >= 0; i--) {
      const lb = lineBadges[i];
      const bw = 54;
      const bh = 46;
      rx -= bw;
      ctx.fillStyle = lb.bg;
      ctx.beginPath();
      ctx.roundRect(rx, (height - bh) / 2, bw, bh, 8);
      ctx.fill();
      ctx.fillStyle = lb.fg || '#111';
      ctx.font = '800 28px "Helvetica Neue", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lb.text, rx + bw / 2, height / 2 + 1);
      rx -= 10;
    }
  }

  return toTexture(canvas, { srgb: true });
}

/**
 * Building facade texture with lit/unlit warm nighttime windows
 */
export function createBuildingFacadeTexture({
  baseColor = '#5e5347',
  cols = 6,
  rows = 5,
  warmBias = 0.72,
  seedInit = 101,
}) {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  let seed = seedInit;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle horizontal stone courses
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(0, y, 512, 2);
  }

  const cw = 512 / cols;
  const ch = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cw + cw * 0.18;
      const wy = r * ch + ch * 0.16;
      const ww = cw * 0.64;
      const wh = ch * 0.66;

      // Dark stone recess frame
      ctx.fillStyle = '#23201d';
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

      const lit = rand() < warmBias;
      if (lit) {
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        const warm = rand() > 0.25;
        grad.addColorStop(0, warm ? '#ffe3a3' : '#d2e8ff');
        grad.addColorStop(0.55, warm ? '#f4b55c' : '#8eb8e5');
        grad.addColorStop(1, warm ? '#9e5c24' : '#4a688a');
        ctx.fillStyle = grad;
        ctx.fillRect(wx, wy, ww, wh);

        // Interior blinds / mullions
        ctx.fillStyle = 'rgba(30,22,16,0.35)';
        ctx.fillRect(wx + ww * 0.48, wy, 3, wh);
        ctx.fillRect(wx, wy + wh * 0.45, ww, 3);
      } else {
        ctx.fillStyle = '#181e29';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = 'rgba(130, 165, 210, 0.12)';
        ctx.fillRect(wx + 3, wy + 3, ww * 0.4, wh * 0.4);
      }
    }
  }

  return toTexture(canvas, { srgb: true });
}

/**
 * Emissive window mask matching createBuildingFacadeTexture
 */
export function createBuildingEmissiveTexture({
  cols = 6,
  rows = 5,
  warmBias = 0.72,
  seedInit = 101,
}) {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 512, 512);

  let seed = seedInit;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cw = 512 / cols;
  const ch = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cw + cw * 0.18;
      const wy = r * ch + ch * 0.16;
      const ww = cw * 0.64;
      const wh = ch * 0.66;
      const lit = rand() < warmBias;
      if (lit) {
        const warm = rand() > 0.25;
        ctx.fillStyle = warm ? '#ffb85c' : '#8ec6ff';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = '#000000';
        ctx.fillRect(wx + ww * 0.48, wy, 3, wh);
        ctx.fillRect(wx, wy + wh * 0.45, ww, 3);
      }
    }
  }

  return toTexture(canvas, { srgb: true });
}

/**
 * Soft radial feathered headlight ground glow texture (no hard rectangle edges!)
 */
export function createHeadlightGlowTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const grad = ctx.createRadialGradient(32, 128, 6, 120, 128, 124);
  grad.addColorStop(0, 'rgba(255, 240, 195, 0.85)');
  grad.addColorStop(0.38, 'rgba(255, 224, 155, 0.38)');
  grad.addColorStop(0.75, 'rgba(255, 210, 125, 0.10)');
  grad.addColorStop(1, 'rgba(255, 200, 100, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Classic Art Deco illuminated clock face texture (for Yong'an landmark tower)
 */
export function createClockFaceTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  const cx = 128;
  const cy = 128;
  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 122);
  grad.addColorStop(0, '#fff3cc');
  grad.addColorStop(0.8, '#f4cf7a');
  grad.addColorStop(1, '#c9933b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2c2116';
  ctx.lineWidth = 5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r1 = i % 3 === 0 ? 84 : 96;
    const r2 = 112;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }
  // Clock hands (approx 9:40 PM Shanghai night!)
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 52, cy - 18);
  ctx.stroke();

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 32, cy + 68);
  ctx.stroke();

  ctx.fillStyle = '#2c2116';
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Detailed convenience store / shopfront interior window texture (replaces flat white glow)
 */
export function createShopInteriorTexture({ cool = false } = {}) {
  const { canvas, ctx } = makeCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (cool) {
    grad.addColorStop(0, '#dff4ff');
    grad.addColorStop(0.45, '#b6d9ec');
    grad.addColorStop(1, '#688396');
  } else {
    grad.addColorStop(0, '#ffe3a8');
    grad.addColorStop(0.5, '#e8a956');
    grad.addColorStop(1, '#7c4c24');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Store shelves & silhouettes inside
  ctx.fillStyle = cool ? 'rgba(30, 55, 80, 0.32)' : 'rgba(55, 28, 12, 0.34)';
  for (let y = 86; y < 230; y += 44) {
    ctx.fillRect(18, y, 476, 10);
    for (let x = 28; x < 480; x += 26) {
      const h = 16 + ((x * 13 + y) % 18);
      ctx.fillRect(x, y - h, 16, h);
    }
  }

  // Dark aluminum glass storefront mullions
  ctx.strokeStyle = '#1f242c';
  ctx.lineWidth = 10;
  ctx.strokeRect(4, 4, 504, 248);
  ctx.lineWidth = 6;
  for (let x = 128; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
