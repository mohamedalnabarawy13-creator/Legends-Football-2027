import * as THREE from 'three';

function applyAniso<T extends THREE.Texture>(tex: T, maxAniso: number, isColor = true): T {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

// Regulation pitch albedo texture (105m x 68m aspect, plus apron)
export function createPitchTexture(maxAniso: number): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 2048;
  const h = 1360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Apron turf base
  ctx.fillStyle = '#1b471e';
  ctx.fillRect(0, 0, w, h);

  // Inner pitch coordinates (leaving realistic surrounding run-off margin)
  const padX = 110;
  const padY = 90;
  const pw = w - padX * 2;
  const ph = h - padY * 2;

  // Alternating mowed grass stripes
  const stripes = 18;
  const sw = pw / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2b7329' : '#236123';
    ctx.fillRect(padX + i * sw, padY, sw + 1, ph);
  }

  // Subtle cross-stripe mower texture
  for (let j = 0; j < 10; j++) {
    ctx.fillStyle = j % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(padX, padY + (ph / 10) * j, pw, ph / 10);
  }

  // Micro blade noise for tactile grass close-up
  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? 'rgba(130,190,90,0.08)' : 'rgba(12,35,12,0.11)';
    ctx.fillRect(x, y, 2, 3);
  }

  // Soft wear around penalty spots and center circle
  const addWear = (cx: number, cy: number, r: number) => {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    grad.addColorStop(0, 'rgba(92, 82, 46, 0.25)');
    grad.addColorStop(1, 'rgba(92, 82, 46, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  addWear(padX + pw * 0.06, padY + ph * 0.5, 90);
  addWear(padX + pw * 0.94, padY + ph * 0.5, 90);
  addWear(padX + pw * 0.5, padY + ph * 0.5, 65);

  // Regulation white lines
  ctx.strokeStyle = 'rgba(244, 248, 252, 0.94)';
  ctx.fillStyle = 'rgba(244, 248, 252, 0.94)';
  ctx.lineWidth = 6;

  // Outer touchlines & goal lines
  ctx.strokeRect(padX, padY, pw, ph);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(padX + pw / 2, padY);
  ctx.lineTo(padX + pw / 2, padY + ph);
  ctx.stroke();

  // Center circle & spot (radius 9.15 / 105 * pw)
  const meterX = pw / 105;
  const meterY = ph / 68;
  ctx.beginPath();
  ctx.arc(padX + pw / 2, padY + ph / 2, 9.15 * meterX, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + pw / 2, padY + ph / 2, 6, 0, Math.PI * 2);
  ctx.fill();

  // Penalty & goal areas on both ends
  const drawBox = (isLeft: boolean) => {
    const gx = isLeft ? padX : padX + pw;
    const dir = isLeft ? 1 : -1;

    // 18-yard box (16.5m x 40.32m)
    const penW = 16.5 * meterX;
    const penH = 40.32 * meterY;
    ctx.strokeRect(isLeft ? gx : gx - penW, padY + (ph - penH) / 2, penW, penH);

    // 6-yard box (5.5m x 18.32m)
    const gW = 5.5 * meterX;
    const gH = 18.32 * meterY;
    ctx.strokeRect(isLeft ? gx : gx - gW, padY + (ph - gH) / 2, gW, gH);

    // Penalty spot (11m)
    const spX = gx + dir * 11 * meterX;
    const spY = padY + ph / 2;
    ctx.beginPath();
    ctx.arc(spX, spY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Penalty arc
    ctx.beginPath();
    if (isLeft) {
      ctx.arc(spX, spY, 9.15 * meterX, -0.64, 0.64);
    } else {
      ctx.arc(spX, spY, 9.15 * meterX, Math.PI - 0.64, Math.PI + 0.64);
    }
    ctx.stroke();
  };

  drawBox(true);
  drawBox(false);

  // Corner arcs
  const cR = 1.4 * meterX;
  [
    [padX, padY, 0, Math.PI / 2],
    [padX + pw, padY, Math.PI / 2, Math.PI],
    [padX + pw, padY + ph, Math.PI, Math.PI * 1.5],
    [padX, padY + ph, Math.PI * 1.5, Math.PI * 2],
  ].forEach(([x, y, s, e]) => {
    ctx.beginPath();
    ctx.arc(x, y, cR, s, e);
    ctx.stroke();
  });

  // Subtle bump map for blade relief
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18000; i++) {
    const v = 90 + Math.floor(Math.random() * 80);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(16, 12);
  applyAniso(bump, maxAniso, false);

  const albedo = new THREE.CanvasTexture(canvas);
  applyAniso(albedo, maxAniso, true);

  return { albedo, bump };
}

export function createSoccerBallTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  // Sleek modern Football Legends geometric panels (navy/blue/silver stars)
  const drawPanel = (cx: number, cy: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      const x = col * 88 + (row % 2 === 1 ? 44 : 18);
      const y = 38 + row * 86;
      drawPanel(x, y, 22, (col + row) % 2 === 0 ? '#0c234d' : '#1b72e8');
    }
  }
  const tex = new THREE.CanvasTexture(c);
  return applyAniso(tex, maxAniso, true);
}

export function createJerseyBackTexture(
  primaryColor: string,
  trimColor: string,
  playerName: string,
  number: number,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fabric weave
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }

  // Collar trim band
  ctx.fillStyle = trimColor;
  ctx.fillRect(0, 0, 256, 18);
  ctx.fillRect(0, 240, 256, 16);

  // Determine contrasting ink color
  const hex = primaryColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const textColor = lum > 0.58 ? '#0a1428' : trimColor;

  // Name
  const label = (playerName || 'LEGEND').toUpperCase().slice(0, 12);
  ctx.fillStyle = textColor;
  ctx.font = 'bold 28px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 66);

  // Back number
  ctx.font = '800 124px "Barlow Condensed", sans-serif';
  ctx.fillText(String(number), 128, 152);

  const tex = new THREE.CanvasTexture(c);
  return applyAniso(tex, maxAniso, true);
}

export function createLedBoardTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#04122d');
  grad.addColorStop(0.5, '#0c4396');
  grad.addColorStop(1, '#04122d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 96);

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 0, 1024, 5);
  ctx.fillRect(0, 91, 1024, 5);

  ctx.font = '800 40px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FOOTBALL LEGENDS   •   PRO ARENA   •   PLAY FAIR   •   FOOTBALL LEGENDS', 512, 50);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return applyAniso(tex, maxAniso, true);
}

export function createGoalNetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(240, 246, 252, 0.85)';
  ctx.lineWidth = 6;
  for (let i = 0; i <= 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export function createScoreboardTexture(
  homeCode: string,
  awayCode: string,
  homeScore: number,
  awayScore: number,
  clockLabel: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#061124';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 24px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOOTBALL LEGENDS', 256, 42);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px "Barlow Condensed", sans-serif';
  ctx.fillText(`${homeCode}   ${homeScore} - ${awayScore}   ${awayCode}`, 256, 134);

  ctx.fillStyle = '#f4c430';
  ctx.font = '700 40px "JetBrains Mono", monospace';
  ctx.fillText(clockLabel, 256, 204);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVarScreenTexture(label: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 160);
  grad.addColorStop(0, '#07224d');
  grad.addColorStop(1, '#020817');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 152);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 46px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VAR', 128, 72);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.fillText(label, 128, 118);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
