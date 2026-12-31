import { INK, box, circle, label, poly } from './scenery';

const cone = (ctx, x) => {
  box(ctx, x - 17, -7, 34, 8, 3, '#ff8a1f');
  poly(ctx, [[x - 12, -7], [x - 3.5, -35], [x + 3.5, -35], [x + 12, -7]], '#ff8a1f');
  poly(ctx, [[x - 8.6, -18], [x - 6, -26], [x + 6, -26], [x + 8.6, -18]], '#fff', 0);
};

const carton = (ctx, x, y, w, h, mark) => {
  box(ctx, x - w / 2, y - h, w, h, 4, '#d9a066', 3.5);
  box(ctx, x - 5, y - h + 2, 10, 9, 1, '#f6dfa8', 0);
  label(ctx, mark, x, y - h / 2 + 4, 12, '#fff', INK, 3.5);
};

const ART = {
  cone: (ctx, { x }) => cone(ctx, x),
  cones: (ctx, { x }) => {
    ctx.beginPath();
    ctx.moveTo(x - 18, -29);
    ctx.quadraticCurveTo(x, -17, x + 18, -29);
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#ff3b5c';
    ctx.stroke();
    cone(ctx, x - 18);
    cone(ctx, x + 18);
  },
  box: (ctx, { x }) => carton(ctx, x, 0, 40, 36, '굿즈'),
  puddle: (ctx, { x, w }) => {
    ctx.beginPath();
    ctx.ellipse(x, 0, w / 2 + 3, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#35a7ff';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    box(ctx, x - w * 0.3, -4, w * 0.28, 3, 2, '#d5f1ff', 0);
    box(ctx, x + w * 0.1, 2, w * 0.18, 2.5, 2, '#d5f1ff', 0);
    for (const [dx, dy] of [[-0.34, -14], [0.06, -19], [0.36, -13]]) {
      circle(ctx, x + w * dx, dy, 3.6, '#8fd6ff', 2);
    }
  },
  carrier: (ctx, { x }) => {
    box(ctx, x - 8, -49, 16, 14, 4, '#d7dbe0', 3);
    box(ctx, x - 17, -40, 34, 36, 8, '#8e6cf0', 3.5);
    for (const dx of [-8, 8]) box(ctx, x + dx - 1.5, -35, 3, 26, 1.5, '#b7a0ff', 0);
    circle(ctx, x - 5, -26, 6.5, '#ffd166', 2);
    circle(ctx, x + 7, -15, 5.5, '#ff8fab', 2);
    circle(ctx, x - 10, -2, 4, '#3a3a3a', 2.5);
    circle(ctx, x + 10, -2, 4, '#3a3a3a', 2.5);
  },
  stack: (ctx, { x }) => {
    carton(ctx, x, 0, 42, 37, '굿즈');
    carton(ctx, x + 2, -37, 38, 34, '한정');
    box(ctx, x - 3, -80, 6, 10, 2, '#8a5a34', 2.5);
    box(ctx, x - 24, -108, 48, 30, 7, '#ff3b5c', 3.5);
    label(ctx, '품절', x, -92, 18, '#fff', INK, 4);
  },
  banner: (ctx, { x }, { top }) => {
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(43, 29, 20, 0.4)';
    for (const dx of [-19, 19]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, -top - 10);
      ctx.lineTo(x + dx, -140);
      ctx.stroke();
    }
    ctx.restore();
    box(ctx, x - 29, -142, 58, 74, 8, '#ffe14d', 3.5);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x - 29, -84, 58, 16, [0, 0, 8, 8]);
    ctx.clip();
    ctx.fillStyle = INK;
    for (let dx = -40; dx < 36; dx += 16) poly(ctx, [[x + dx, -68], [x + dx + 8, -84], [x + dx + 16, -84], [x + dx + 8, -68]], INK, 0);
    ctx.restore();
    box(ctx, x - 29, -84, 58, 16, [0, 0, 8, 8], 'transparent', 3.5);
    label(ctx, '점프', x, -123, 19, INK, '#fff', 4);
    label(ctx, '금지!', x, -101, 19, '#e8173d', '#fff', 4);
  },
};

export const drawObstacle = (ctx, obstacle, x, frame) => {
  ctx.lineJoin = 'round';
  ART[obstacle.kind](ctx, { x, w: obstacle.w }, frame);
};

export const drawStick = (ctx, x, y, angle) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  circle(ctx, 0, -5, 15, 'rgba(255, 244, 150, 0.55)');
  box(ctx, -3.5, 0, 7, 15, 3, '#00b050', 2.5);
  const points = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 5.5 : 11.5;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    return [Math.cos(a) * r, -6 + Math.sin(a) * r];
  });
  ctx.lineJoin = 'round';
  poly(ctx, points, '#ffe14d', 2.5);
  ctx.restore();
};

export const drawGate = (ctx, x, meters) => {
  for (const dx of [-52, 52]) box(ctx, x + dx - 4, -250, 8, 250, 3, '#fff', 2);
  box(ctx, x - 68, -282, 136, 44, 12, '#00b050', 3.5);
  label(ctx, `${meters}m 돌파`, x, -259, 20, '#fff', INK, 5);
};
