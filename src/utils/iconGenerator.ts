import { IconStyleConfig } from '../types/project';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderLauncherIconCanvas(
  icon: IconStyleConfig,
  size: number,
  round = false
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);

  const pad = size * 0.06;
  const box = size - pad * 2;

  ctx.save();
  if (round) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, box / 2, 0, Math.PI * 2);
    ctx.closePath();
  } else {
    drawRoundedRect(ctx, pad, pad, box, box, size * 0.22);
  }
  ctx.clip();

  // Solid base fill + subtle diagonal depth gradient
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, icon.bgColor);
  grad.addColorStop(1, shadeColor(icon.bgColor, -18));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle geometric arc motif in top-right
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.arc(size * 0.82, size * 0.18, size * 0.36, 0, Math.PI * 2);
  ctx.fill();

  // Motif glyph above initials
  ctx.fillStyle = icon.accentColor;
  const cx = size / 2;
  if (icon.motif === 'crescent') {
    const cy = size * 0.33;
    const r = size * 0.13;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = icon.bgColor;
    ctx.beginPath();
    ctx.arc(cx + r * 0.42, cy - r * 0.18, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon.motif === 'book') {
    const bw = size * 0.26;
    const bh = size * 0.18;
    const bx = cx - bw / 2;
    const by = size * 0.23;
    ctx.strokeStyle = icon.accentColor;
    ctx.lineWidth = Math.max(2, size * 0.032);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, by + bh * 0.15);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by + bh);
    ctx.lineTo(cx, by + bh * 1.1);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx + bw, by);
    ctx.closePath();
    ctx.stroke();
  } else {
    const sw = size * 0.22;
    const sh = size * 0.24;
    const sy = size * 0.21;
    ctx.beginPath();
    ctx.moveTo(cx, sy);
    ctx.lineTo(cx + sw / 2, sy + sh * 0.25);
    ctx.lineTo(cx + sw / 2, sy + sh * 0.65);
    ctx.quadraticCurveTo(cx, sy + sh, cx, sy + sh);
    ctx.quadraticCurveTo(cx, sy + sh, cx - sw / 2, sy + sh * 0.65);
    ctx.lineTo(cx - sw / 2, sy + sh * 0.25);
    ctx.closePath();
    ctx.fill();
  }

  // Initials typography
  const label = (icon.initials || 'RH').slice(0, 3).toUpperCase();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = label.length === 3 ? size * 0.24 : size * 0.29;
  ctx.font = `700 ${Math.round(fontSize)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(label, cx, size * 0.67);

  ctx.restore();
  return canvas;
}

export function generateIconPngBlob(
  icon: IconStyleConfig,
  size: number,
  round = false
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = renderLauncherIconCanvas(icon, size, round);
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Gagal membuat gambar ikon PNG'));
    }, 'image/png');
  });
}

function shadeColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  if (Number.isNaN(num)) return hex;
  const amt = Math.round(2.55 * percent);
  const r = Math.min(255, Math.max(0, (num >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
