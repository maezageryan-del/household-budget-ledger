// Plain-canvas charts, no library. Two kinds:
//   drawDonut(canvas, slices) — share of spending by envelope.
//   drawBars(canvas, rows)    — planned vs actual per envelope.
// Both read the canvas size from its CSS box and scale for device pixel ratio.

const CHART_COLORS = ['#1f3a5f', '#2e7d5b', '#c98a2b', '#7a5c9e', '#b3543f', '#4a7a96',
  '#8a9a3b', '#a05a7a', '#5b7a3a', '#96683f', '#3f6d6d', '#8c6d3f'];

function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function drawDonut(canvas, slices) {
  if (!canvas) return;
  const { ctx, w, h } = setupCanvas(canvas);
  const total = slices.reduce((s, x) => s + x.value, 0);
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 8, inner = r * 0.58;
  ctx.clearRect(0, 0, w, h);
  if (!total) {
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    return;
  }
  let start = -Math.PI / 2;
  slices.forEach((s, i) => {
    const frac = s.value / total;
    const end = start + frac * Math.PI * 2;
    ctx.fillStyle = CHART_COLORS[i % CHART_COLORS.length];
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, end);
    ctx.closePath();
    ctx.fill();
    start = end;
  });
  ctx.fillStyle = '#fdf9ef';
  ctx.beginPath(); ctx.arc(cx, cy, inner, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f3a5f';
  ctx.font = '700 22px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(money0(total), cx, cy - 8);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#5c5648';
  ctx.fillText('spent in Nov', cx, cy + 12);
}

function drawBars(canvas, rows) {
  // rows: [{ label, planned, actual }]
  if (!canvas) return;
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);
  const labelW = 118, top = 8, bottom = 22, gap = 8;
  const rowH = (h - top - bottom) / rows.length;
  const barH = Math.min(11, (rowH - gap) / 2);
  const max = Math.max(1, ...rows.flatMap((r) => [r.planned, r.actual]));
  const plotW = w - labelW - 8 - 130; // leave room for the "$actual / $planned" label
  ctx.font = '12px Georgia, serif';
  rows.forEach((r, i) => {
    const y = top + i * rowH;
    ctx.fillStyle = '#3d3a33';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(r.label, labelW - 8, y + rowH / 2);
    // planned bar (light)
    const pw = (r.planned / max) * plotW;
    ctx.fillStyle = '#d8cdb4';
    ctx.fillRect(labelW, y + (rowH - gap) / 2 - barH - 1, pw, barH);
    // actual bar (ink, red when over)
    const aw = (r.actual / max) * plotW;
    ctx.fillStyle = r.actual > r.planned ? '#b3543f' : '#1f3a5f';
    ctx.fillRect(labelW, y + (rowH - gap) / 2 + 1, aw, barH);
    ctx.fillStyle = '#5c5648';
    ctx.textAlign = 'left';
    const label = money0(r.actual) + ' / ' + money0(r.planned);
    const labelX = Math.min(labelW + Math.max(pw, aw) + 6, w - ctx.measureText(label).width - 4);
    ctx.fillText(label, labelX, y + rowH / 2);
  });
  // legend
  ctx.fillStyle = '#d8cdb4'; ctx.fillRect(labelW, h - 14, 12, 8);
  ctx.fillStyle = '#5c5648'; ctx.textAlign = 'left'; ctx.fillText('planned', labelW + 16, h - 10);
  ctx.fillStyle = '#1f3a5f'; ctx.fillRect(labelW + 78, h - 14, 12, 8);
  ctx.fillStyle = '#5c5648'; ctx.fillText('actual', labelW + 94, h - 10);
}
