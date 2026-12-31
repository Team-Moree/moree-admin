export const RATIOS = {
  reel: { width: 1080, height: 1920, label: '릴스 9:16' },
  feed: { width: 1080, height: 1350, label: '피드 4:5' },
};

export const SAFE_HEIGHT = 1350;

const FONT_CSS = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
const FONT_FAMILY = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
const FONT_WEIGHTS = [500, 600, 800];
const FONT_TIMEOUT_MS = 4000;
const PHOTO_PLACEHOLDER = '사진을 올려주세요';

const MARGIN = 73;
const TEXT_WIDTH = 1080 - MARGIN * 2;
const TITLE_BOTTOM = 1153;
const TITLE = { weight: 800, tracking: -0.02, size: 102, minSize: 60, maxLines: 3, maxWidth: TEXT_WIDTH, lineHeight: 119 / 102, maxHeight: 480 };
const SUBTITLE = { weight: 500, tracking: -0.02, size: 43, minSize: 32, maxLines: 1, wrapSize: 32, wrapLines: 3, maxWidth: TEXT_WIDTH, lineHeight: 1.3, maxHeight: 200 };

const ICONS = {
  book: [
    { color: '#5CC46F', points: [[6, 10], [28, 0], [45, 7], [37, 60], [20, 55], [0, 59]] },
    { color: '#A4F0B0', points: [[50, 8], [68, 1], [87, 13], [77, 65], [60, 57], [42, 62]] },
  ],
  flag: [
    { color: '#70E783', points: [[9, 8], [89, 0], [86, 62], [69, 62], [54, 76], [55, 62], [0, 62]] },
  ],
};

let stylesheet = null;

function loadStylesheet() {
  stylesheet ??= new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = FONT_CSS;
    link.onload = resolve;
    link.onerror = () => {
      stylesheet = null;
      link.remove();
      resolve();
    };
    document.head.appendChild(link);
  });
  return stylesheet;
}

export function loadFonts(text) {
  const loading = loadStylesheet()
    .then(() => Promise.all(FONT_WEIGHTS.map((weight) => (
      document.fonts.load(`${weight} 40px "Pretendard Variable"`, `${text}${PHOTO_PLACEHOLDER}`)
    ))))
    .catch(() => {});
  return Promise.race([loading, new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS))]);
}

function setFont(ctx, weight, size, tracking = 0) {
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  ctx.letterSpacing = `${size * tracking}px`;
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function wrap(ctx, text, maxWidth) {
  const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });
  const widthOf = (value) => ctx.measureText(value).width;
  let broken = false;
  const lines = text.split('\n').flatMap((paragraph) => {
    const result = [];
    let line = '';
    paragraph.split(/\s+/).filter(Boolean).forEach((word) => {
      const next = line ? `${line} ${word}` : word;
      if (widthOf(next) <= maxWidth) {
        line = next;
        return;
      }
      if (line) result.push(line);
      line = '';
      if (widthOf(word) <= maxWidth) {
        line = word;
        return;
      }
      broken = true;
      for (const { segment } of segmenter.segment(word)) {
        if (line && widthOf(line + segment) > maxWidth) {
          result.push(line);
          line = '';
        }
        line += segment;
      }
    });
    result.push(line);
    return result;
  });
  return { lines, broken };
}

function fitText(ctx, text, spec) {
  const value = text.trim();
  if (!value) return null;
  const { weight, tracking, size, minSize, maxLines, wrapSize = size, wrapLines = maxLines, maxWidth, lineHeight, maxHeight } = spec;
  const paragraphs = value.split('\n').length;

  const attempt = (fontSize, limit, allowBreak) => {
    setFont(ctx, weight, fontSize, tracking);
    const { lines, broken } = wrap(ctx, value, maxWidth);
    const pitch = fontSize * lineHeight;
    if ((broken && !allowBreak) || lines.length > Math.max(limit, paragraphs) || lines.length * pitch > maxHeight) return null;
    const width = Math.max(...lines.map((line) => ctx.measureText(line).width));
    return { weight, tracking, size: fontSize, lines, pitch, width };
  };

  for (let fontSize = size; fontSize >= minSize; fontSize -= 2) {
    const fitted = attempt(fontSize, maxLines, false);
    if (fitted) return fitted;
  }
  for (let fontSize = Math.round(wrapSize); fontSize > 1; fontSize -= 1) {
    const fitted = attempt(fontSize, wrapLines, true);
    if (fitted) return fitted;
  }
  return attempt(1, Infinity, true);
}

function drawLines(ctx, fitted, x, firstCenter, color) {
  setFont(ctx, fitted.weight, fitted.size, fitted.tracking);
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  fitted.lines.forEach((line, index) => ctx.fillText(line, x, firstCenter + index * fitted.pitch));
}

function drawPhoto(ctx, { photo, photoView }, area, fit) {
  if (!photo) {
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(area.x, area.y, area.width, area.height);
    setFont(ctx, 600, 48);
    ctx.fillStyle = '#737373';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(PHOTO_PLACEHOLDER, area.x + area.width / 2, area.y + area.height / 2);
    return { x: 0, y: 0 };
  }
  const pick = fit === 'cover' ? Math.max : Math.min;
  const scale = pick(area.width / photo.width, area.height / photo.height) * photoView.zoom;
  const width = photo.width * scale;
  const height = photo.height * scale;
  const slack = { x: Math.abs(area.width - width) / 2, y: Math.abs(area.height - height) / 2 };
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.width, area.height);
  ctx.clip();
  ctx.drawImage(
    photo,
    area.x + (area.width - width) / 2 + photoView.x * slack.x,
    area.y + (area.height - height) / 2 + photoView.y * slack.y,
    width,
    height,
  );
  ctx.restore();
  return slack;
}

const fullCanvas = ({ width, height }) => ({ x: 0, y: 0, width, height });

function drawFade(ctx, input, from, to, color, stops) {
  const gradient = ctx.createLinearGradient(0, from, 0, to);
  stops.forEach(([offset, alpha]) => {
    gradient.addColorStop(offset, `${color}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
  });
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, input.width, input.height);
}

function drawLogo(ctx, logo, color, centerX, centerY, width) {
  if (!logo) return;
  const tinted = document.createElement('canvas');
  tinted.width = logo.width;
  tinted.height = logo.height;
  const tint = tinted.getContext('2d');
  tint.drawImage(logo, 0, 0);
  tint.globalCompositeOperation = 'source-in';
  tint.fillStyle = color;
  tint.fillRect(0, 0, tinted.width, tinted.height);
  const height = (width * logo.height) / logo.width;
  ctx.drawImage(tinted, centerX - width / 2, centerY - height / 2, width, height);
}

const drawCornerLogo = (ctx, input, color) => drawLogo(ctx, input.logo, color, 946, input.safeTop + 111, 121);

const drawBottomLogo = (ctx, input) => drawLogo(ctx, input.logo, '#ffffff', input.width / 2, input.height - 79, 121);

function drawIcon(ctx, name, x, bottom) {
  const shapes = ICONS[name];
  const height = Math.max(...shapes.flatMap((shape) => shape.points.map(([, y]) => y)));
  shapes.forEach(({ color, points }) => {
    ctx.beginPath();
    points.forEach(([px, py]) => ctx.lineTo(x + px, bottom - height + py));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  });
}

function layoutBottomBlock(ctx, input) {
  const title = fitText(ctx, input.title, TITLE);
  const subtitle = fitText(ctx, input.subtitle, SUBTITLE);
  const bottom = input.safeTop + TITLE_BOTTOM;
  const titleFirst = title && bottom - (title.lines.length - 1) * title.pitch;
  const subtitleLast = title ? titleFirst - (title.size / 2 + 54) : bottom;
  const subtitleFirst = subtitle && subtitleLast - (subtitle.lines.length - 1) * subtitle.pitch;

  let top = bottom + 30;
  if (title) top = titleFirst - title.size / 2;
  if (subtitle) top = subtitleFirst - subtitle.size / 2;

  const icon = (title || subtitle) && ICONS[input.icon] ? input.icon : null;
  const iconBottom = top - (subtitle ? 46 : 34);
  if (icon) top = iconBottom - 76;

  return {
    top,
    paint(color) {
      ctx.textAlign = 'left';
      if (title) drawLines(ctx, title, MARGIN, titleFirst, color);
      if (subtitle) drawLines(ctx, subtitle, MARGIN, subtitleFirst, color);
      if (icon) drawIcon(ctx, icon, MARGIN + 4, iconBottom);
    },
  };
}

const BUBBLES = {
  pill: {
    text: { weight: 500, tracking: -0.02, size: 25, minSize: 21, maxLines: 5, maxWidth: 460, lineHeight: 1.3, maxHeight: 420 },
    color: '#ffffff',
    measure: (textWidth, textHeight) => {
      const width = textWidth + 56;
      const height = textHeight + 24;
      return { width, height, left: width / 2, right: width / 2, top: height / 2, bottom: height / 2 + 13 };
    },
    paint(ctx, { width, height }) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.roundRect(-width / 2, -height / 2, width, height, 14);
      ctx.moveTo(-13, height / 2);
      ctx.lineTo(13, height / 2);
      ctx.lineTo(0, height / 2 + 13);
      ctx.fill();
    },
  },
  cloud: {
    text: { weight: 500, size: 28, minSize: 22, maxLines: 5, maxWidth: 420, lineHeight: 1.25, maxHeight: 400 },
    color: '#111111',
    measure: (textWidth, textHeight) => {
      const radiusX = textWidth / 2 + 22;
      const radiusY = textHeight / 2 + 22;
      const bump = clamp(Math.min(radiusX, radiusY) * 0.36, 18, 34);
      const halfWidth = radiusX + bump * 0.6;
      const halfHeight = radiusY + bump * 0.6;
      return { radiusX, radiusY, bump, left: halfWidth, right: halfWidth, top: halfHeight, bottom: halfHeight };
    },
    paint(ctx, { radiusX, radiusY, bump }) {
      const count = Math.max(8, Math.round((Math.PI * (radiusX + radiusY)) / (bump * 1.35)));
      const circles = Array.from({ length: count }, (_, index) => {
        const angle = (index / count) * Math.PI * 2;
        return [Math.cos(angle) * (radiusX - bump * 0.4), Math.sin(angle) * (radiusY - bump * 0.4)];
      });
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 5;
      circles.forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, bump, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.fillStyle = '#ffffff';
      circles.forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, bump, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.beginPath();
      ctx.ellipse(0, 0, radiusX - bump * 0.4, radiusY - bump * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  speech: {
    text: { weight: 500, size: 50, minSize: 36, maxLines: 4, maxWidth: 480, lineHeight: 1.28, maxHeight: 400 },
    color: '#333333',
    tilt: (-5 * Math.PI) / 180,
    measure: (textWidth, textHeight) => {
      const width = textWidth + 96;
      const height = textHeight + 56;
      const half = width / 2 + height * 0.05;
      const rise = height / 2 + width * 0.05;
      return { width, height, left: half, right: half, top: rise, bottom: rise + 46 };
    },
    paint(ctx, { width, height }) {
      const x = width / 2;
      const y = height / 2;
      const radius = Math.min(height * 0.42, 70);
      ctx.beginPath();
      ctx.moveTo(-x + radius, -y);
      ctx.bezierCurveTo(-x / 3, -y - 8, x / 3, -y + 4, x - radius, -y);
      ctx.quadraticCurveTo(x, -y, x, -y + radius);
      ctx.lineTo(x, y - radius);
      ctx.quadraticCurveTo(x, y, x - radius, y);
      ctx.lineTo(width * 0.2, y);
      ctx.quadraticCurveTo(width * 0.22, y + 30, width * 0.3, y + 44);
      ctx.quadraticCurveTo(width * 0.12, y + 34, width * 0.04, y);
      ctx.lineTo(-x + radius, y);
      ctx.quadraticCurveTo(-x, y, -x, y - radius);
      ctx.lineTo(-x, -y + radius);
      ctx.quadraticCurveTo(-x, -y, -x + radius, -y);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.stroke();
    },
  },
};

function drawBubble(ctx, input, kind) {
  const { text, color, tilt = 0, measure, paint } = BUBBLES[kind];
  const fitted = fitText(ctx, input.extra, text);
  if (!fitted) return null;
  const textHeight = fitted.lines.length * fitted.pitch;
  const shape = measure(fitted.width, textHeight);
  const centerX = clamp(input.extraPos.x * input.width, shape.left + 12, input.width - shape.right - 12);
  const centerY = clamp(
    input.safeTop + input.extraPos.y * SAFE_HEIGHT,
    input.safeTop + shape.top + 12,
    input.safeTop + SAFE_HEIGHT - shape.bottom - 12,
  );
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(tilt);
  paint(ctx, shape);
  ctx.textAlign = 'center';
  drawLines(ctx, fitted, 0, -textHeight / 2 + fitted.pitch / 2, color);
  ctx.restore();
  return {
    x: centerX - shape.left,
    y: centerY - shape.top,
    width: shape.left + shape.right,
    height: shape.top + shape.bottom,
    centerX,
    centerY,
  };
}

function drawBottomDark(ctx, input) {
  const block = layoutBottomBlock(ctx, input);
  const slack = drawPhoto(ctx, input, fullCanvas(input), 'cover');
  const from = Math.min(input.height * 0.55, block.top - 40);
  drawFade(ctx, input, from, input.height, '#000000', [[0, 0], [0.45, 0.62], [1, 0.88]]);
  block.paint('#ffffff');
  drawCornerLogo(ctx, input, '#ffffff');
  return { slack, bubble: drawBubble(ctx, input, 'pill') };
}

function drawBottomColor(ctx, input) {
  const block = layoutBottomBlock(ctx, input);
  const slack = drawPhoto(ctx, input, fullCanvas(input), 'cover');
  const from = Math.min(input.safeTop + 690, block.top - 80);
  drawFade(ctx, input, from, input.safeTop + 1200, input.color, [[0, 0], [0.3, 0.42], [0.6, 0.82], [1, 1]]);
  block.paint('#ffffff');
  drawCornerLogo(ctx, input, input.color);
  if (input.safeTop > 0) drawBottomLogo(ctx, input);
  return { slack, bubble: drawBubble(ctx, input, 'cloud') };
}

function drawTopCenter(ctx, input) {
  const title = fitText(ctx, input.title, TITLE);
  const subtitle = fitText(ctx, input.subtitle, SUBTITLE);
  const subtitleFirst = input.safeTop + 166;
  const subtitleLast = subtitle && subtitleFirst + (subtitle.lines.length - 1) * subtitle.pitch;
  let titleFirst = null;
  if (title) titleFirst = subtitle ? subtitleLast + title.size / 2 + 54 : input.safeTop + 140 + title.size / 2;
  const textBottom = title ? titleFirst + (title.lines.length - 1) * title.pitch : subtitleLast ?? 0;

  const slack = drawPhoto(ctx, input, fullCanvas(input), 'cover');
  const to = Math.max(input.height * 0.55, textBottom + 260);
  drawFade(ctx, input, 0, to, input.color, [[0, 1], [0.25, 0.86], [0.62, 0.55], [1, 0]]);
  ctx.textAlign = 'center';
  if (subtitle) drawLines(ctx, subtitle, input.width / 2, subtitleFirst, '#ffffff');
  if (title) drawLines(ctx, title, input.width / 2, titleFirst, '#ffffff');
  drawBottomLogo(ctx, input);
  return { slack, bubble: drawBubble(ctx, input, 'pill') };
}

function drawLabel(ctx, fitted, centerX, top) {
  const radius = 18;
  const padding = 8;
  setFont(ctx, fitted.weight, fitted.size);
  const widths = fitted.lines.map((line) => (line ? ctx.measureText(line).width + 56 : 0));
  const nearlyEqual = (a, b) => a && b && a !== b && Math.abs(a - b) < radius * 3;
  for (let index = 1; index < widths.length; index += 1) {
    for (let at = index; at > 0 && nearlyEqual(widths[at - 1], widths[at]); at -= 1) {
      widths[at - 1] = Math.max(widths[at - 1], widths[at]);
      widths[at] = widths[at - 1];
    }
  }
  ctx.beginPath();
  widths.forEach((width, index) => {
    if (!width) return;
    const upper = (widths[index - 1] ?? 0) >= width ? 0 : radius;
    const lower = (widths[index + 1] ?? 0) >= width ? 0 : radius;
    ctx.roundRect(centerX - width / 2, top + index * fitted.pitch, width, fitted.pitch + padding * 2, [upper, upper, lower, lower]);
  });
  ctx.fillStyle = '#000000';
  ctx.fill();
  ctx.textAlign = 'center';
  drawLines(ctx, fitted, centerX, top + padding + fitted.pitch / 2, '#ffffff');
  return top + fitted.lines.length * fitted.pitch + padding * 2;
}

function drawMeme(ctx, input) {
  const centerX = input.width / 2;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, input.width, input.height);

  const title = fitText(ctx, input.title, { weight: 600, size: 76, minSize: 52, maxLines: 3, maxWidth: 880, lineHeight: 1.22, maxHeight: 420 });
  const subtitle = fitText(ctx, input.subtitle, { ...SUBTITLE, size: 56, minSize: 40, wrapSize: 44, maxHeight: 220 });

  let textBottom = input.safeTop + 30;
  if (title) textBottom = drawLabel(ctx, title, centerX, input.safeTop + 70);
  if (subtitle) {
    const first = textBottom + 36 + subtitle.size / 2;
    ctx.textAlign = 'center';
    drawLines(ctx, subtitle, centerX, first, '#111111');
    textBottom = first + (subtitle.lines.length - 1) * subtitle.pitch + subtitle.size / 2;
  }

  const top = textBottom + 40;
  const area = { x: 60, y: top, width: input.width - 120, height: input.safeTop + 1190 - top };
  const slack = drawPhoto(ctx, input, area, 'contain');
  drawLogo(ctx, input.logo, '#A5DCAE', centerX, input.height - 90 - input.safeTop * 0.4, 190);
  return { slack, bubble: drawBubble(ctx, input, 'speech') };
}

function drawGridPaper(ctx, { width, height }) {
  const cell = 67;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#d9e6fa';
  for (let x = (width % cell) / 2; x < width; x += cell) ctx.fillRect(x, 0, 2.5, height);
  for (let y = (height % cell) / 2; y < height; y += cell) ctx.fillRect(0, y, width, 2.5);
}

function drawGrid(ctx, input) {
  drawGridPaper(ctx, input);
  const block = layoutBottomBlock(ctx, input);
  const top = input.safeTop + 170;
  const area = { x: 40, y: top, width: input.width - 80, height: Math.max(block.top - 30 - top, 200) };
  const slack = drawPhoto(ctx, input, area, 'contain');
  block.paint('#000000');
  drawCornerLogo(ctx, input, '#000000');
  return { slack, bubble: drawBubble(ctx, input, 'pill') };
}

export const TEMPLATES = [
  {
    id: 'bottom-dark',
    name: '하단 제목',
    description: '사진 위에 아래쪽이 어두워지고 왼쪽 하단에 제목',
    defaults: { color: '#000000', extraPos: { x: 0.76, y: 0.48 } },
    controls: ['icon'],
    draw: drawBottomDark,
  },
  {
    id: 'bottom-color',
    name: '컬러 하단',
    description: '아래쪽이 단색으로 채워지고 구름 말풍선',
    defaults: { color: '#C20D36', extraPos: { x: 0.15, y: 0.37 } },
    controls: ['color', 'icon'],
    draw: drawBottomColor,
  },
  {
    id: 'top-center',
    name: '상단 제목',
    description: '위쪽 색 그라데이션에 가운데 정렬 제목',
    defaults: { color: '#000000', extraPos: { x: 0.77, y: 0.5 } },
    controls: ['color'],
    draw: drawTopCenter,
  },
  {
    id: 'meme',
    name: '밈 자막',
    description: '흰 배경에 검은 자막 상자와 말풍선',
    defaults: { color: '#000000', extraPos: { x: 0.27, y: 0.8 } },
    controls: [],
    draw: drawMeme,
  },
  {
    id: 'grid',
    name: '모음집',
    description: '모눈종이 배경에 왼쪽 하단 검은 제목',
    defaults: { color: '#000000', extraPos: { x: 0.74, y: 0.18 } },
    controls: ['icon'],
    draw: drawGrid,
  },
];

export function render(canvas, templateId, input) {
  const ctx = canvas.getContext('2d');
  const scale = canvas.width / input.width;
  canvas.height = Math.round(input.height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  return TEMPLATES.find((template) => template.id === templateId).draw(ctx, input);
}
