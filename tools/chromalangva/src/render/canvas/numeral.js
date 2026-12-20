// Размеры пробоин и черта между треугольниками во всех стилях письма.
export function numeralCellMetrics(cell, r, minRadius = 1.3, maxRatio = 0.13, dotRatio = 0.34) {
  const R = r * 0.92;
  const far = Math.max(0.01, ...cell.points.map(({ x, y }) => Math.hypot(x, y)));
  const pitch = cell.pitch || 1;
  const scale = Math.min(R * 1.3, R * 0.84 / (far + pitch * 0.36));
  const step = pitch * scale;
  const radius = Math.max(minRadius, Math.min(r * maxRatio, step * dotRatio));
  return { scale, step, radius: cell.divider ? Math.min(radius, step * dotRatio) : radius };
}

export function drawNumeralDivider(ctx, divider, cx, { scale, step }, color) {
  if (!divider) return;
  const [a, b] = divider;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.min(1.2, step * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + a.x * scale, a.y * scale);
  ctx.lineTo(cx + b.x * scale, b.y * scale);
  ctx.stroke();
  ctx.restore();
}
