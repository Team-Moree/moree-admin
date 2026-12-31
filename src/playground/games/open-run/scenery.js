export const INK = '#2b1d14';

export const box = (ctx, x, y, w, h, r, fill, line = 3, stroke = INK) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.lineWidth = line;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
};

export const circle = (ctx, x, y, r, fill, line = 0, stroke = INK) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.lineWidth = line;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
};

export const poly = (ctx, points, fill, line = 3, stroke = INK) => {
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.lineWidth = line;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
};

export const label = (ctx, text, x, y, size, fill, stroke = INK, line = 4) => {
  ctx.font = `900 ${size}px system-ui, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (line) {
    ctx.lineWidth = line;
    ctx.strokeStyle = stroke;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
};

const SOFT = 'rgba(43, 29, 20, 0.4)';

const hash = (n) => {
  const value = Math.sin(n * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

const tiles = (offset, width, view, draw) => {
  const first = Math.floor(offset / width);
  for (let i = first; i * width - offset < view + width; i += 1) draw(i * width - offset, i);
};

const PROPS = {
  street: (ctx, x, i, theme) => {
    const h = 62 + hash(i) * 40;
    box(ctx, x + 8, -h, 74, h, 6, theme.near, 2, SOFT);
    box(ctx, x + 4, -h - 10, 82, 14, 5, theme.roof, 2, SOFT);
    for (const dx of [20, 52]) box(ctx, x + dx, -h + 18, 18, 20, 4, '#bfe6f5', 2, SOFT);
    if (i % 2 === 0) {
      for (let n = 0; n < 3; n += 1) circle(ctx, x + 98 + n * 15, -12, 9, '#d8a67f', 2, SOFT);
    }
  },
  cafe: (ctx, x, i, theme) => {
    box(ctx, x + 8, -92, 96, 92, 6, theme.near, 2, SOFT);
    for (let n = 0; n < 6; n += 1) {
      box(ctx, x + 6 + n * 17, -98, 17, 24, [0, 0, 9, 9], n % 2 ? '#fff' : theme.roof, 2, SOFT);
    }
    box(ctx, x + 18, -56, 42, 40, 5, '#cdeefa', 2, SOFT);
    box(ctx, x + 72, -48, 22, 48, [8, 8, 0, 0], theme.far, 2, SOFT);
    circle(ctx, x + 56, -116, 13, '#fff', 2, SOFT);
    label(ctx, '♥', x + 56, -115, 14, theme.roof, SOFT, 0);
  },
  gacha: (ctx, x, i) => {
    const colors = ['#ff9fbc', '#ffd166', '#8ee0a8'];
    for (let n = 0; n < 3; n += 1) {
      const left = x + 8 + n * 36;
      box(ctx, left, -44, 32, 44, 5, colors[(n + i + 3) % 3], 2, SOFT);
      circle(ctx, left + 16, -60, 18, '#eafcff', 2, SOFT);
      circle(ctx, left + 10, -56, 6, colors[(n + i + 4) % 3]);
      circle(ctx, left + 22, -60, 6, colors[(n + i + 5) % 3]);
      circle(ctx, left + 16, -22, 6, '#fff', 2, SOFT);
    }
  },
  booth: (ctx, x, i, theme) => {
    box(ctx, x + 10, -38, 96, 38, 4, theme.near, 2, SOFT);
    box(ctx, x + 10, -46, 96, 12, 4, theme.roof, 2, SOFT);
    for (let n = 0; n < 3; n += 1) box(ctx, x + 18 + n * 28, -70, 20, 24, 3, ['#ffd1dc', '#c9f2d5', '#ffe9a8'][n], 2, SOFT);
    for (let n = 0; n < 5; n += 1) {
      poly(ctx, [[x + n * 26, -122 + (n % 2) * 5], [x + n * 26 + 18, -122 + (n % 2) * 5], [x + n * 26 + 9, -104 + (n % 2) * 5]], n % 2 ? theme.roof : '#ffd166', 2, SOFT);
    }
  },
  party: (ctx, x, i, theme) => {
    const sway = hash(i) * 14;
    for (const [dx, h, color] of [[26, 96, theme.near], [46, 118, '#9fdcff'], [66, 92, '#b8f0a8']]) {
      ctx.beginPath();
      ctx.moveTo(x + 46, -26);
      ctx.lineTo(x + dx, -h - sway);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = SOFT;
      ctx.stroke();
      circle(ctx, x + dx, -h - sway - 12, 14, color, 2, SOFT);
    }
    box(ctx, x + 28, -28, 36, 28, 5, theme.roof, 2, SOFT);
    box(ctx, x + 28, -34, 36, 10, 5, '#fff', 2, SOFT);
  },
  isekai: (ctx, x, i, theme) => {
    const h = 40 + hash(i) * 56;
    poly(ctx, [[x + 14, 0], [x + 28, -h], [x + 44, 0]], theme.near, 2, SOFT);
    poly(ctx, [[x + 40, 0], [x + 52, -h * 0.6], [x + 64, 0]], theme.roof, 2, SOFT);
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.ellipse(x + 100, -70, 22, 46, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(126, 240, 216, 0.28)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = theme.roof;
      ctx.stroke();
    }
  },
};

export const drawScenery = (ctx, theme, { dist, view, top, bottom, time }) => {
  const sky = ctx.createLinearGradient(0, -top, 0, 0);
  sky.addColorStop(0, theme.sky[0]);
  sky.addColorStop(1, theme.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -top - 20, view + 40, top + 20);

  if (theme.prop === 'isekai') {
    for (let n = 0; n < 40; n += 1) {
      const x = ((hash(n) * 900 - dist * 0.04) % 520 + 520) % 520;
      circle(ctx, x, -40 - hash(n + 7) * (top - 60), 1 + hash(n + 3) * 1.6, '#fff6c9');
    }
  } else {
    tiles(dist * 0.08 + time * 6, 210, view, (x, i) => {
      const y = -270 - hash(i + 11) * 90;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(x + 40, y, 18, 0, Math.PI * 2);
      ctx.arc(x + 62, y - 9, 22, 0, Math.PI * 2);
      ctx.arc(x + 86, y, 16, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  tiles(dist * 0.15, 76, view, (x, i) => {
    const h = 90 + hash(i + 5) * 120;
    box(ctx, x, -h, 64, h + 4, [10, 10, 0, 0], theme.far, 0);
    for (let row = 0; row < 3; row += 1) {
      box(ctx, x + 12, -h + 16 + row * 24, 12, 12, 3, 'rgba(255, 255, 255, 0.45)', 0);
      box(ctx, x + 40, -h + 16 + row * 24, 12, 12, 3, 'rgba(255, 255, 255, 0.45)', 0);
    }
  });

  tiles(dist * 0.45, 148, view, (x, i) => PROPS[theme.prop](ctx, x, i, theme));

  ctx.fillStyle = theme.ground;
  ctx.fillRect(-20, 0, view + 40, bottom + 20);
  ctx.fillStyle = theme.edge;
  ctx.fillRect(-20, 0, view + 40, 12);
  ctx.fillStyle = INK;
  ctx.fillRect(-20, -1.5, view + 40, 3.5);
  tiles(dist, 64, view, (x) => {
    poly(ctx, [[x + 14, 12], [x + 18, 12], [x + 4, 44], [x, 44]], theme.edge, 0);
  });
  tiles(dist, 128, view, (x, i) => {
    box(ctx, x + hash(i) * 60, 58 + hash(i + 2) * 60, 26, 6, 3, theme.edge, 0);
  });
};
