export const RATIOS = {
  reel: { width: 1080, height: 1920, label: '릴스 9:16' },
  feed: { width: 1080, height: 1350, label: '피드 4:5' },
  app: { width: 1080, height: 1080, label: '앱 모리픽 1:1' },
};

const SAFE_HEIGHT = 1350;

export function frameOf({ height }) {
  const frameHeight = Math.min(height, SAFE_HEIGHT);
  return { frameHeight, safeTop: (height - frameHeight) / 2 };
}

export const STICKER_MIN = 160;
const STICKER_MAX = 640;
const STICKER_UPSCALE = 1.25;

export const stickerCap = (image) => Math.min(STICKER_MAX, Math.round(Math.max(image.width, image.height) * STICKER_UPSCALE));

export const STICKERS = [
  ['goods-thief', '굿즈털이범'], ['butler', '집사'], ['center', '센터'], ['gamer', '프로게이머'], ['birthday', '생일 축하'],
  ['keyring', '메지루시'], ['waiting', '언제 오려나'], ['boss', '일진짱'], ['fan', '치규'], ['maid', '메이드'],
  ['duke', '북부대공'], ['popper', '폭죽'], ['youngest', '막내'], ['photo', '증명사진'], ['doll', '인형 자랑'],
  ['wizard', '마법사'], ['snack', '눈치'], ['director', '감독'], ['variety', '예능천재'], ['camera', '촬영감독'],
  ['mainvocal', '메보'], ['pudding', '푸딩'], ['cheer', '응원'], ['fanart', '팬아트'], ['villainess', '악녀'],
  ['face-messy', '꼬질'], ['face-glasses', '안경'], ['face-angel', '엔젤'], ['face-angry', '열받은'],
].map(([id, name]) => ({ id, name }));

const FONT_CSS = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
const FONT_FAMILY = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
const FONT_WEIGHTS = [500, 600, 800];
const FONT_TIMEOUT_MS = 4000;
const PHOTO_PLACEHOLDER = '사진을 올려주세요';

const MARGIN = 73;
const TEXT_WIDTH = 1080 - MARGIN * 2;
const TITLE_FOOT = 197;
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

const isDark = (color) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35;
};

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function drawSpeedLines(ctx, { area, ink }) {
  const random = seeded(7);
  const centerX = area.x + area.width / 2;
  const centerY = area.y + area.height / 2;
  const outer = Math.hypot(area.width, area.height) * 0.75;
  const count = 170;
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  for (let index = 0; index < count; index += 1) {
    const angle = ((index + random() * 0.8) / count) * Math.PI * 2;
    const reach = 0.74 + random() * 0.26;
    const half = 0.002 + random() * 0.007;
    ctx.moveTo(centerX + Math.cos(angle) * area.width * 0.53 * reach, centerY + Math.sin(angle) * area.height * 0.53 * reach);
    ctx.lineTo(centerX + Math.cos(angle - half) * outer, centerY + Math.sin(angle - half) * outer);
    ctx.lineTo(centerX + Math.cos(angle + half) * outer, centerY + Math.sin(angle + half) * outer);
  }
  ctx.fill();
}

function drawScreentone(ctx, { area, ink, corner }) {
  const cell = 26;
  const originX = corner.includes('right') ? area.x + area.width : area.x;
  const originY = corner.includes('bottom') ? area.y + area.height : area.y;
  const reach = Math.min(area.width, area.height) * 0.8;
  ctx.fillStyle = ink;
  ctx.globalAlpha = ink === '#ffffff' ? 0.75 : 0.55;
  ctx.beginPath();
  for (let row = 0; row * cell <= area.height + cell; row += 1) {
    for (let column = 0; column * cell <= area.width + cell; column += 1) {
      const x = area.x + column * cell + (row % 2) * (cell / 2);
      const y = area.y + row * cell;
      const radius = cell * 0.46 * (1 - Math.hypot(x - originX, y - originY) / reach);
      if (radius > 1) {
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
    }
  }
  ctx.fill();
}

const SPARKLES = [
  [0.09, 0.15, 58], [0.17, 0.22, 24], [0.87, 0.24, 46], [0.94, 0.32, 20], [0.07, 0.44, 30], [0.91, 0.5, 62],
  [0.83, 0.57, 24], [0.11, 0.63, 40], [0.22, 0.07, 20], [0.68, 0.09, 28], [0.95, 0.72, 22], [0.05, 0.8, 20],
];

function drawSparkles(ctx, { area, ink, clear }) {
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink === '#ffffff' ? 'rgba(0, 0, 0, 0.28)' : 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  SPARKLES.forEach(([fx, fy, radius]) => {
    const x = area.x + fx * area.width;
    const y = area.y + fy * area.height;
    if (clear.some((hole) => Math.hypot((x - hole.x) / (hole.rx + radius), (y - hole.y) / (hole.ry + radius)) < 1)) return;
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.quadraticCurveTo(x + radius * 0.12, y - radius * 0.12, x + radius * 0.78, y);
    ctx.quadraticCurveTo(x + radius * 0.12, y + radius * 0.12, x, y + radius);
    ctx.quadraticCurveTo(x - radius * 0.12, y + radius * 0.12, x - radius * 0.78, y);
    ctx.quadraticCurveTo(x - radius * 0.12, y - radius * 0.12, x, y - radius);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  });
}

export const EFFECTS = [
  { id: 'none', name: '없음' },
  { id: 'speed', name: '집중선', draw: drawSpeedLines },
  { id: 'screentone', name: '스크린톤', draw: drawScreentone },
  { id: 'sparkle', name: '반짝이', draw: drawSparkles },
];

function drawEffect(ctx, input, { area = fullCanvas(input), ink = '#ffffff', corner = 'top-left', clear = [] } = {}) {
  const effect = EFFECTS.find((item) => item.id === input.effect);
  if (!effect?.draw) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.width, area.height);
  ctx.clip();
  clear.forEach(({ x, y, rx, ry }) => {
    ctx.beginPath();
    ctx.rect(0, 0, input.width, input.height);
    ctx.moveTo(x + rx, y);
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip('evenodd');
  });
  effect.draw(ctx, { area, ink, corner, clear });
  ctx.restore();
}

const cornerLogoArea = (input) => ({ x: 946, y: input.safeTop + 111, rx: 112, ry: 52 });

const bottomLogoArea = (input) => ({ x: input.width / 2, y: input.height - 79, rx: 112, ry: 46 });

function drawSticker(ctx, input, spot) {
  const image = input.sticker;
  if (!image) return null;
  const size = Math.min(input.stickerSize ?? spot.size, stickerCap(image));
  const scale = size / Math.max(image.width, image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  let centerX = spot.centerX ?? (spot.left === undefined ? spot.right - width / 2 : spot.left + width / 2);
  let centerY = spot.bottom - height / 2;
  if (input.stickerPos) {
    centerX = input.stickerPos.x * input.width;
    centerY = input.safeTop + input.stickerPos.y * input.frameHeight;
  }
  const x = centerX - width / 2;
  const y = centerY - height / 2;
  ctx.drawImage(image, x, y, width, height);
  return { x, y, width, height, centerX, centerY, size };
}

const roomFor = (preferred, room) => Math.min(preferred, Math.max(240, room));

function aboveBlock(input, block, side, size) {
  const bottom = block.top - 16;
  return {
    ...(side === 'left' ? { left: MARGIN - 20 } : { right: input.width - 40 }),
    bottom,
    size: roomFor(size, bottom - input.safeTop - 180),
  };
}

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

function drawPhoto(ctx, { photo, photoView }, area, fit, radius = 0) {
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
  if (radius) ctx.roundRect(area.x, area.y, area.width, area.height, radius);
  else ctx.rect(area.x, area.y, area.width, area.height);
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

function layoutBottomBlock(ctx, input, { scale = 1, foot = TITLE_FOOT } = {}) {
  const title = fitText(ctx, input.title, TITLE);
  const subtitle = fitText(ctx, input.subtitle, SUBTITLE);
  const bottom = input.safeTop + input.frameHeight - foot;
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
    top: bottom - (bottom - top) * scale,
    paint(color) {
      ctx.save();
      ctx.translate(MARGIN, bottom);
      ctx.scale(scale, scale);
      ctx.translate(-MARGIN, -bottom);
      ctx.textAlign = 'left';
      if (title) drawLines(ctx, title, MARGIN, titleFirst, color);
      if (subtitle) drawLines(ctx, subtitle, MARGIN, subtitleFirst, color);
      if (icon) drawIcon(ctx, icon, MARGIN + 4, iconBottom);
      ctx.restore();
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
  hand: {
    text: { weight: 500, size: 46, minSize: 32, maxLines: 4, maxWidth: 500, lineHeight: 1.3, maxHeight: 320 },
    color: '#111111',
    measure: (textWidth, textHeight) => {
      const width = textWidth * 1.16 + 104;
      const height = textHeight + 92;
      return { width, height, left: width / 2 + 4, right: width / 2 + 4, top: height / 2 + 6, bottom: height * 0.66 + 4 };
    },
    paint(ctx, { width, height }, { tailLeft }) {
      const x = width / 2;
      const y = height / 2;
      ctx.save();
      if (tailLeft) ctx.scale(-1, 1);
      ctx.beginPath();
      ctx.moveTo(-x * 0.4, -y);
      ctx.bezierCurveTo(x * 0.2, -y * 1.04, x * 0.66, -y * 1.02, x * 0.86, -y * 0.72);
      ctx.bezierCurveTo(x * 1.03, -y * 0.4, x * 1.01, y * 0.25, x * 0.82, y * 0.66);
      ctx.lineTo(x * 0.96, y * 1.3);
      ctx.lineTo(x * 0.56, y * 0.88);
      ctx.bezierCurveTo(x * 0.1, y * 1.0, -x * 0.56, y * 1.06, -x * 0.84, y * 0.68);
      ctx.bezierCurveTo(-x * 1.05, y * 0.36, -x * 1.04, -y * 0.3, -x * 0.82, -y * 0.66);
      ctx.bezierCurveTo(-x * 0.7, -y * 0.9, -x * 0.56, -y * 0.99, -x * 0.4, -y);
      ctx.closePath();
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.stroke();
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

function drawBubble(ctx, input, kind, { spot, tailToward } = {}) {
  const { text, color, tilt = 0, measure, paint } = BUBBLES[kind];
  const fitted = fitText(ctx, input.extra, text);
  if (!fitted) return null;
  const textHeight = fitted.lines.length * fitted.pitch;
  const shape = measure(fitted.width, textHeight);
  const wanted = input.extraPos
    ? { x: input.extraPos.x * input.width, y: input.safeTop + input.extraPos.y * input.frameHeight }
    : spot;
  const centerX = clamp(wanted.x, shape.left + 12, input.width - shape.right - 12);
  const centerY = clamp(wanted.y, input.safeTop + shape.top + 12, input.safeTop + input.frameHeight - shape.bottom - 12);
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(tilt);
  paint(ctx, shape, { tailLeft: tailToward !== undefined && tailToward < centerX });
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
  drawEffect(ctx, input, { clear: [cornerLogoArea(input)] });
  const from = Math.min(input.height * 0.55, block.top - 40);
  drawFade(ctx, input, from, input.height, '#000000', [[0, 0], [0.45, 0.62], [1, 0.88]]);
  const sticker = drawSticker(ctx, input, aboveBlock(input, block, 'left', 340));
  block.paint('#ffffff');
  drawCornerLogo(ctx, input, '#ffffff');
  return { slack, sticker, bubble: drawBubble(ctx, input, 'pill') };
}

function drawBottomColor(ctx, input) {
  const block = layoutBottomBlock(ctx, input);
  const slack = drawPhoto(ctx, input, fullCanvas(input), 'cover');
  drawEffect(ctx, input, { clear: [cornerLogoArea(input)] });
  const end = input.safeTop + input.frameHeight - 150;
  const from = Math.min(input.safeTop + input.frameHeight - 660, block.top - 80);
  drawFade(ctx, input, from, end, input.color, [[0, 0], [0.3, 0.42], [0.6, 0.82], [1, 1]]);
  const sticker = drawSticker(ctx, input, aboveBlock(input, block, 'right', 340));
  block.paint('#ffffff');
  drawCornerLogo(ctx, input, input.color);
  if (input.safeTop > 0) drawBottomLogo(ctx, input);
  return { slack, sticker, bubble: drawBubble(ctx, input, 'cloud') };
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
  drawEffect(ctx, input, { corner: 'bottom-right', clear: [bottomLogoArea(input)] });
  const to = Math.max(input.height * 0.55, textBottom + 260);
  drawFade(ctx, input, 0, to, input.color, [[0, 1], [0.25, 0.86], [0.62, 0.55], [1, 0]]);
  const floor = input.height - 40;
  const sticker = drawSticker(ctx, input, { left: 36, bottom: floor, size: roomFor(360, floor - textBottom - 90) });
  ctx.textAlign = 'center';
  if (subtitle) drawLines(ctx, subtitle, input.width / 2, subtitleFirst, '#ffffff');
  if (title) drawLines(ctx, title, input.width / 2, titleFirst, '#ffffff');
  drawBottomLogo(ctx, input);
  return { slack, sticker, bubble: drawBubble(ctx, input, 'pill') };
}

const LABEL_PADDING = 8;

const labelBottom = (fitted, top) => top + fitted.lines.length * fitted.pitch + LABEL_PADDING * 2;

function drawLabel(ctx, fitted, centerX, top) {
  const radius = 18;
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
    ctx.roundRect(centerX - width / 2, top + index * fitted.pitch, width, fitted.pitch + LABEL_PADDING * 2, [upper, upper, lower, lower]);
  });
  ctx.fillStyle = '#000000';
  ctx.fill();
  ctx.textAlign = 'center';
  drawLines(ctx, fitted, centerX, top + LABEL_PADDING + fitted.pitch / 2, '#ffffff');
}

function drawMeme(ctx, input) {
  const centerX = input.width / 2;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, input.width, input.height);

  const title = fitText(ctx, input.title, { weight: 600, size: 76, minSize: 52, maxLines: 3, maxWidth: 880, lineHeight: 1.22, maxHeight: 420 });
  const subtitle = fitText(ctx, input.subtitle, { ...SUBTITLE, size: 56, minSize: 40, wrapSize: 44, maxHeight: 220 });

  let textBottom = input.safeTop + 30;
  if (title) textBottom = labelBottom(title, input.safeTop + 70);
  let subtitleFirst = null;
  if (subtitle) {
    subtitleFirst = textBottom + 36 + subtitle.size / 2;
    textBottom = subtitleFirst + (subtitle.lines.length - 1) * subtitle.pitch + subtitle.size / 2;
  }

  const top = textBottom + 40;
  const area = { x: 60, y: top, width: input.width - 120, height: input.safeTop + input.frameHeight - 160 - top };
  const logoY = input.height - 90 - input.safeTop * 0.4;
  const slack = drawPhoto(ctx, input, area, 'contain');
  drawEffect(ctx, input, {
    ink: '#111111',
    corner: 'bottom-left',
    clear: [
      { x: centerX, y: (input.safeTop + 70 + textBottom) / 2, rx: 640, ry: (textBottom - input.safeTop - 70) / 2 + 90 },
      { x: centerX, y: logoY, rx: 150, ry: 62 },
    ],
  });
  const floor = input.safeTop + input.frameHeight - 24;
  const sticker = drawSticker(ctx, input, { right: input.width - 30, bottom: floor, size: roomFor(360, floor - top) });
  if (title) drawLabel(ctx, title, centerX, input.safeTop + 70);
  if (subtitle) {
    ctx.textAlign = 'center';
    drawLines(ctx, subtitle, centerX, subtitleFirst, '#111111');
  }
  drawLogo(ctx, input.logo, '#A5DCAE', centerX, logoY, 190);
  return { slack, sticker, bubble: drawBubble(ctx, input, 'speech') };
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
  const short = input.frameHeight < SAFE_HEIGHT;
  const block = layoutBottomBlock(ctx, input, short ? { scale: 0.8, foot: 130 } : undefined);
  const top = input.safeTop + (short ? 150 : 170);
  const area = { x: 40, y: top, width: input.width - 80, height: Math.max(block.top - 30 - top, 200) };
  const slack = drawPhoto(ctx, input, area, 'contain');
  const textHeight = input.safeTop + input.frameHeight - (short ? 70 : 130) - block.top;
  drawEffect(ctx, input, {
    ink: '#111111',
    clear: [{ x: 420, y: block.top + textHeight / 2, rx: 700, ry: textHeight / 2 + 100 }, cornerLogoArea(input)],
  });
  const sticker = drawSticker(ctx, input, aboveBlock(input, block, 'right', 320));
  block.paint('#000000');
  drawCornerLogo(ctx, input, '#000000');
  return { slack, sticker, bubble: drawBubble(ctx, input, 'pill') };
}

const GUIDE_INK = '#073521';
const GUIDE_TITLE = { ...TITLE, size: 88, minSize: 52, lineHeight: 1.24, maxHeight: 340 };
const GUIDE_SUBTITLE = { ...SUBTITLE, size: 46, maxHeight: 180 };

function drawCard(ctx, input, area) {
  const radius = 44;
  ctx.save();
  ctx.shadowColor = 'rgba(7, 53, 33, 0.18)';
  ctx.shadowBlur = 44 * ctx.getTransform().a;
  ctx.shadowOffsetY = 14 * ctx.getTransform().a;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(area.x, area.y, area.width, area.height, radius);
  ctx.fill();
  ctx.restore();
  return drawPhoto(ctx, input, area, 'cover', radius);
}

function drawGuide(ctx, input) {
  const dark = isDark(input.color);
  const ink = dark ? '#ffffff' : GUIDE_INK;
  const centerX = input.width / 2;
  ctx.fillStyle = input.color;
  ctx.fillRect(0, 0, input.width, input.height);
  drawFade(ctx, input, 0, input.height * 0.7, '#ffffff', [[0, dark ? 0.08 : 0.4], [1, 0]]);

  const title = fitText(ctx, input.title, GUIDE_TITLE);
  const subtitle = fitText(ctx, input.subtitle, GUIDE_SUBTITLE);
  const top = input.safeTop + 112;
  let textBottom = top - 40;
  let titleFirst = null;
  if (title) {
    titleFirst = top + title.size / 2;
    textBottom = titleFirst + (title.lines.length - 1) * title.pitch + title.size / 2;
  }
  let subtitleFirst = null;
  if (subtitle) {
    subtitleFirst = (title ? textBottom + 30 : top) + subtitle.size / 2;
    textBottom = subtitleFirst + (subtitle.lines.length - 1) * subtitle.pitch + subtitle.size / 2;
  }

  const logoY = input.safeTop + input.frameHeight - 84;
  const floor = logoY - 66;
  const card = { x: 90, y: textBottom + 46, width: input.width - 180, height: Math.max(floor - 20 - textBottom - 46, 240) };
  const slack = input.photo ? drawCard(ctx, input, card) : { x: 0, y: 0 };

  drawEffect(ctx, input, {
    ink: dark ? '#ffffff' : '#111111',
    corner: 'bottom-right',
    clear: [
      { x: centerX, y: (top + textBottom) / 2, rx: 560, ry: (textBottom - top) / 2 + 120 },
      { x: centerX, y: logoY, rx: 170, ry: 66 },
    ],
  });

  const bubbleFit = fitText(ctx, input.extra, BUBBLES.hand.text);
  const bubbleRoom = bubbleFit ? bubbleFit.lines.length * bubbleFit.pitch + 92 : 0;
  const spot = input.photo
    ? { right: input.width - 40, bottom: floor + 30, size: roomFor(380, floor - textBottom - 120) }
    : { centerX: bubbleFit ? centerX + 180 : centerX, bottom: floor, size: roomFor(640, floor - textBottom - 40 - bubbleRoom * 0.4) };
  const sticker = drawSticker(ctx, input, spot);
  const mollyTop = sticker ? spot.bottom - sticker.height : 0;

  ctx.textAlign = 'center';
  if (title) drawLines(ctx, title, centerX, titleFirst, ink);
  if (subtitle) drawLines(ctx, subtitle, centerX, subtitleFirst, ink);
  drawLogo(ctx, input.logo, ink, centerX, logoY, 210);
  const bubble = drawBubble(ctx, input, 'hand', {
    spot: { x: 280, y: input.photo ? floor - bubbleRoom / 2 - 30 : Math.max(textBottom + 40 + bubbleRoom / 2, mollyTop + 20) },
    tailToward: sticker?.centerX,
  });
  return { slack, sticker, bubble };
}

export const TEMPLATES = [
  {
    id: 'bottom-dark',
    name: '하단 제목',
    description: '사진 위에 아래쪽이 어두워지고 왼쪽 하단에 제목',
    defaults: { color: '#000000', extraPos: { x: 0.76, y: 0.48 }, shortExtraPos: { x: 0.78, y: 0.29 } },
    controls: ['icon'],
    draw: drawBottomDark,
  },
  {
    id: 'bottom-color',
    name: '컬러 하단',
    description: '아래쪽이 단색으로 채워지고 구름 말풍선',
    defaults: { color: '#C20D36', extraPos: { x: 0.15, y: 0.37 }, shortExtraPos: { x: 0.17, y: 0.26 } },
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
    defaults: { color: '#000000', extraPos: { x: 0.27, y: 0.8 }, shortExtraPos: { x: 0.23, y: 0.76 } },
    controls: [],
    draw: drawMeme,
  },
  {
    id: 'grid',
    name: '모음집',
    description: '모눈종이 배경에 왼쪽 하단 검은 제목',
    defaults: { color: '#000000', extraPos: { x: 0.74, y: 0.18 }, shortExtraPos: { x: 0.2, y: 0.24 } },
    controls: ['icon'],
    draw: drawGrid,
  },
  {
    id: 'mori',
    name: '모리 안내',
    description: '연두 배경에 몰리와 손그림 말풍선, 사진은 선택',
    defaults: { color: '#EDF9C6', sticker: 'youngest' },
    presets: [{ label: '브랜드 색', colors: ['#EDF9C6', '#00854A', '#073521', '#FFFFFF', '#FFF3D6', '#FFE3EC', '#E3F0FF'] }],
    controls: ['color'],
    photoOptional: true,
    draw: drawGuide,
  },
];

export function render(canvas, templateId, input) {
  const ctx = canvas.getContext('2d');
  const scale = canvas.width / input.width;
  canvas.height = Math.round(input.height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  const { defaults, draw } = TEMPLATES.find((template) => template.id === templateId);
  const frame = frameOf(input);
  const short = frame.frameHeight < SAFE_HEIGHT;
  const extraPos = input.extraPos ?? (short ? defaults.shortExtraPos : null) ?? defaults.extraPos ?? null;
  return draw(ctx, { ...input, ...frame, extraPos });
}
