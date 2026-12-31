export const RATIOS = {
  reel: { width: 1080, height: 1920, label: '릴스 9:16' },
  feed: { width: 1080, height: 1350, label: '피드 4:5' },
  app: { width: 1080, height: 1080, label: '앱 모리픽 1:1' },
};

export const ORIGINAL = 'original';

export const sizeOf = (ratio, photo) => (ratio === ORIGINAL ? photo ?? RATIOS.app : RATIOS[ratio]);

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
const FONT_WEIGHTS = [400, 500, 600, 700, 800, 900];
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

function wrap(ctx, text, maxWidth, keepSpaces) {
  const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });
  const widthOf = (value) => ctx.measureText(value).width;
  let broken = false;
  const lines = text.split('\n').flatMap((paragraph) => {
    const result = [];
    let line = '';
    let started = false;
    const words = keepSpaces ? paragraph.split(' ') : paragraph.split(/\s+/).filter(Boolean);
    words.forEach((word) => {
      const next = line || (keepSpaces && started) ? `${line} ${word}` : word;
      started = true;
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
  const { weight, tracking, size, minSize, maxLines, wrapSize = size, wrapLines = maxLines, maxWidth, lineHeight, maxHeight, nudge = 0, keepSpaces } = spec;
  if (!text.trim()) return null;
  const value = keepSpaces ? text.replace(/^\s*\n|\s+$/g, '') : text.trim();
  const paragraphs = value.split('\n').length;

  const attempt = (fontSize, limit, allowBreak) => {
    setFont(ctx, weight, fontSize, tracking);
    const { lines, broken } = wrap(ctx, value, maxWidth, keepSpaces);
    const pitch = fontSize * lineHeight;
    if ((broken && !allowBreak) || lines.length > Math.max(limit, paragraphs) || lines.length * pitch > maxHeight) return null;
    const width = Math.max(...lines.map((line) => ctx.measureText(line).width));
    return { weight, tracking, size: fontSize, lines, pitch, width, nudge };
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
  fitted.lines.forEach((line, index) => ctx.fillText(line, x, firstCenter + fitted.size * fitted.nudge + index * fitted.pitch));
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
    measure: (textWidth, textHeight, tail) => {
      const width = textWidth + 56;
      const height = textHeight + 24;
      return { width, height, left: width / 2, right: width / 2, top: height / 2, bottom: height / 2 + (tail ? 13 : 0) };
    },
    paint(ctx, { width, height }, { tail }) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.roundRect(-width / 2, -height / 2, width, height, 14);
      if (tail) {
        ctx.moveTo(-13, height / 2);
        ctx.lineTo(13, height / 2);
        ctx.lineTo(0, height / 2 + 13);
      }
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
  chip: {
    text: { nudge: 0.035, weight: 400, tracking: -0.4 / 24, size: 24, minSize: 20, maxLines: 5, maxWidth: 460, lineHeight: 32 / 24, maxHeight: 420 },
    color: '#ffffff',
    measure: (textWidth, textHeight, tail) => {
      const width = textWidth + 40;
      const height = textHeight + 27;
      return { width, height, left: width / 2, right: width / 2, top: height / 2, bottom: height / 2 + (tail ? 15 : 0) };
    },
    paint(ctx, { width, height }, { tail }) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.roundRect(-width / 2, -height / 2, width, height, 12);
      if (tail) {
        ctx.moveTo(-22, height / 2 - 7);
        ctx.lineTo(22, height / 2 - 7);
        ctx.lineTo(3, height / 2 + 13.5);
        ctx.quadraticCurveTo(0, height / 2 + 16.5, -3, height / 2 + 13.5);
        ctx.closePath();
      }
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

function drawBubble(ctx, input, kind, chip, { spot, tailToward } = {}) {
  const { text, color, tilt = 0, measure, paint } = BUBBLES[kind];
  const fitted = fitText(ctx, chip.text, text);
  if (!fitted) return null;
  const textHeight = fitted.lines.length * fitted.pitch;
  const shape = measure(fitted.width, textHeight, chip.tail);
  const wanted = chip.pos
    ? { x: chip.pos.x * input.width, y: input.safeTop + chip.pos.y * input.frameHeight }
    : spot;
  const centerX = clamp(wanted.x, shape.left + 12, input.width - shape.right - 12);
  const centerY = clamp(wanted.y, input.safeTop + shape.top + 12, input.safeTop + input.frameHeight - shape.bottom - 12);
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(tilt);
  paint(ctx, shape, { tail: chip.tail, tailLeft: tailToward !== undefined && tailToward < centerX });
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

const SPOT_OFFSETS = [[0, 0], [1, -40], [0, -190]];

function drawBubbles(ctx, input, kind, { spot, tailToward } = {}) {
  return input.chips.map((chip, index) => {
    const [mirror, lift] = SPOT_OFFSETS[index];
    return drawBubble(ctx, input, kind, chip, {
      tailToward,
      spot: spot && { x: mirror ? input.width - spot.x : spot.x, y: spot.y + lift },
    });
  });
}

const chipSpot = (base, index) => base && [
  base,
  { x: 1 - base.x, y: clamp(base.y - 0.03, 0, 1) },
  { x: base.x, y: clamp(base.y - 0.17, 0, 1) },
][index];

const LOGO_BOX = { left: 888, top: 96, width: 120, height: 30 };
const FIGMA_NUDGE = 0.035;
const COVER_MARGIN = 72;
const COVER_TITLE = { nudge: FIGMA_NUDGE, keepSpaces: true, weight: 800, size: 100, minSize: 60, maxLines: 3, maxWidth: 936, lineHeight: 1.2, maxHeight: 480 };
const COVER_SUBTITLE = { nudge: FIGMA_NUDGE, weight: 500, tracking: -0.6 / 42, size: 42, minSize: 32, maxLines: 1, wrapSize: 32, wrapLines: 3, maxWidth: 936, lineHeight: 59 / 42, maxHeight: 200 };
const COVER_ICONS = {
  book: { x: 6, y: 18, width: 89, height: 64, colors: ['#5bbd6a', '#9fdb96'] },
  flag: { x: 6, y: 11, width: 89, height: 78, colors: ['#71e783'] },
};

function drawCoverIcon(ctx, name, top) {
  const shapes = ICONS[name];
  const box = COVER_ICONS[name];
  const points = shapes.flatMap((shape) => shape.points);
  const scaleX = box.width / Math.max(...points.map(([x]) => x));
  const scaleY = box.height / Math.max(...points.map(([, y]) => y));
  shapes.forEach(({ points: path }, index) => {
    ctx.beginPath();
    path.forEach(([x, y]) => ctx.lineTo(COVER_MARGIN + box.x + x * scaleX, top + box.y + y * scaleY));
    ctx.closePath();
    ctx.fillStyle = box.colors[index];
    ctx.fill();
  });
}

function layoutCoverBlock(ctx, input) {
  const title = fitText(ctx, input.title, COVER_TITLE);
  const subtitle = fitText(ctx, input.subtitle, COVER_SUBTITLE);
  const bottom = input.safeTop + input.frameHeight - 140;
  const titleTop = title ? bottom - title.lines.length * title.pitch : bottom;
  const subtitleBottom = title ? titleTop - 12 : bottom;
  const subtitleTop = subtitle ? subtitleBottom - subtitle.lines.length * subtitle.pitch : titleTop;
  const icon = (title || subtitle) && ICONS[input.icon] ? input.icon : null;
  const iconTop = subtitleTop - 24 - 100;
  return {
    top: icon ? iconTop : subtitleTop,
    paint(color) {
      ctx.textAlign = 'left';
      if (title) drawLines(ctx, title, COVER_MARGIN, titleTop + title.pitch / 2, color);
      if (subtitle) drawLines(ctx, subtitle, COVER_MARGIN, subtitleTop + subtitle.pitch / 2, color);
      if (icon) drawCoverIcon(ctx, icon, iconTop);
    },
  };
}

function drawBottomDark(ctx, input) {
  const block = layoutCoverBlock(ctx, input);
  const light = input.tone === 'black';
  const ink = light ? '#000000' : '#ffffff';
  const frameBottom = input.safeTop + input.frameHeight;
  const slack = drawPhoto(ctx, input, fullCanvas(input), 'cover');
  drawEffect(ctx, input, { ink: light ? '#111111' : '#ffffff', clear: [cornerLogoArea(input)] });
  if (light) {
    drawFade(ctx, input, Math.min(frameBottom - 682, block.top - 40), frameBottom, '#ffffff', [[0, 0], [1, 1]]);
  } else {
    drawFade(ctx, input, Math.min(frameBottom - 749, block.top - 40), frameBottom, '#000000', [[0, 0], [1, 0.52]]);
    drawFade(ctx, input, 0, input.safeTop + 241, '#000000', [[0, 0.2], [1, 0]]);
  }
  const sticker = drawSticker(ctx, input, aboveBlock(input, block, 'left', 340));
  block.paint(ink);
  drawLogo(ctx, input.logo, ink, LOGO_BOX.left + LOGO_BOX.width / 2, input.safeTop + LOGO_BOX.top + LOGO_BOX.height / 2, LOGO_BOX.width);
  return { slack, sticker, bubbles: drawBubbles(ctx, input, 'chip') };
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
  return { slack, sticker, bubbles: drawBubbles(ctx, input, 'cloud') };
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
  return { slack, sticker, bubbles: drawBubbles(ctx, input, 'pill') };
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
  return { slack, sticker, bubbles: drawBubbles(ctx, input, 'speech') };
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
  return { slack, sticker, bubbles: drawBubbles(ctx, input, 'pill') };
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

  const bubbleFit = fitText(ctx, input.chips[0]?.text ?? '', BUBBLES.hand.text);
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
  const bubbles = drawBubbles(ctx, input, 'hand', {
    spot: { x: 280, y: input.photo ? floor - bubbleRoom / 2 - 30 : Math.max(textBottom + 40 + bubbleRoom / 2, mollyTop + 20) },
    tailToward: sticker?.centerX,
  });
  return { slack, sticker, bubbles };
}

const WORDMARK = [
  [0.0, 1.2, false, 'M66.3 1.9L52.6 45.3L38.2 5.8L0 8.2L5.1 100.1L33.7 98.1L30.3 51.2L42.8 80.5L60.4 79.3L72.4 40.7L75.6 96.7L104.7 94.9L98.8 0L66.3 1.9Z'],
  [110.1, 0.2, true, 'M45.6 0C17.6 -0.1 0.1 18.6 0 45.3C-0 56 3 65.4 8.3 72.8L8.3 72.8C20.6 91.5 43.2 100.1 45.3 100.8L45.4 100.8L45.4 100.8C47.5 100.1 70.2 91.7 82.6 73.1L82.6 73.1C87.9 65.7 90.9 56.3 90.9 45.6C91 18.1 72.5 0.1 45.6 0ZM45.4 62.9C36.3 62.9 29.8 56.2 29.8 46.9C29.9 37.5 35.9 30.9 45.5 30.9C54.7 31 61.1 37.3 61.1 47C61 56.4 54.6 62.9 45.4 62.9Z'],
  [297.5, 2.7, false, 'M67.7 29L67 0L0 5.6L2.6 95.6L65.4 97.1L65.4 70.8L29.3 73L29.5 61.7L56 61.7L56 39.3L29.8 39.3L30 28.8L67.7 29Z'],
  [371.7, 4.7, false, 'M67.6 2.8L4.8 0L0 92.4L60.8 96.6L62.7 71.4L26.9 71.2L26.9 59.6L54.3 59.6L54.3 40.5L26.7 40.5L26.6 29.1L66.3 31.4L67.6 2.8Z'],
  [206.7, 0.0, false, 'M71.3 58.2C87.6 46.2 84 21.7 72.6 11.1C61.7 0.9 45.6 0.2 33 0.2L33 0.2L26.6 0.2C26.6 0.2 26.6 0.2 26.6 0.2L5.4 0L0 98L30.6 98L31.2 75.9L63.3 110L83.1 87.8L56.4 64.8C61.4 63.7 66.5 61.7 71.3 58.2L71.3 58.2ZM49.4 41.8C43.7 48.2 31.4 45.4 31.4 45.4L31.4 27.1C31.4 27.1 37.5 25.9 43.7 27.3C51.1 28.9 54.2 36.6 49.4 41.8Z'],
];

const BRAND_GREEN = '#01864c';
const REELS_PILL = { weight: 800, tracking: -0.02, size: 64, minSize: 40, maxLines: 1, wrapSize: 40, wrapLines: 2, maxWidth: 800, lineHeight: 89 / 64, maxHeight: 200 };
const REELS_TITLE = { weight: 900, tracking: -0.01, size: 130, minSize: 84, maxLines: 2, wrapSize: 100, wrapLines: 5, maxWidth: 940, lineHeight: 1.2, maxHeight: 720 };

function drawOutlined(ctx, fitted, centerX, firstCenter, color) {
  const outline = (fitted.size * 30) / 130;
  setFont(ctx, fitted.weight, fitted.size, fitted.tracking);
  const widths = fitted.lines.map((line) => ctx.measureText(line).width);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = outline * 2;
  ctx.lineJoin = 'round';
  fitted.lines.forEach((line, index) => ctx.strokeText(line, centerX, firstCenter + index * fitted.pitch));
  ctx.fillStyle = '#ffffff';
  widths.slice(1).forEach((width, index) => {
    const joined = Math.min(width, widths[index]);
    if (joined) ctx.fillRect(centerX - joined / 2, firstCenter + index * fitted.pitch, joined, fitted.pitch);
  });
  drawLines(ctx, fitted, centerX, firstCenter, color);
}

function drawReview(ctx, input) {
  const centerX = input.width / 2;
  const slack = drawPhoto(ctx, input, fullCanvas(input), 'cover');
  drawEffect(ctx, input);
  const sticker = drawSticker(ctx, input, { right: input.width - 30, bottom: input.safeTop + input.frameHeight - 30, size: 340 });
  const label = fitText(ctx, input.subtitle, REELS_PILL);
  const title = fitText(ctx, input.title, REELS_TITLE);
  const pillHeight = label ? label.lines.length * label.pitch + 35 : 0;
  const titleHeight = title ? title.lines.length * title.pitch : 0;
  const gap = label && title ? 55 : 0;
  const top = Math.max(input.safeTop + input.frameHeight * 0.478 - (pillHeight + gap + titleHeight) / 2, input.safeTop + 30);
  if (label) {
    ctx.fillStyle = BRAND_GREEN;
    ctx.beginPath();
    ctx.roundRect(centerX - 432, top, 864, pillHeight, 187);
    ctx.fill();
    ctx.textAlign = 'center';
    drawLines(ctx, label, centerX, top + 17.5 + label.pitch / 2, '#ffffff');
  }
  if (title) {
    drawOutlined(ctx, title, centerX, top + pillHeight + gap + title.pitch / 2, input.tone === 'green' ? BRAND_GREEN : '#000000');
  }
  return { slack, sticker, bubbles: [] };
}

const WINDOW_TITLE = { weight: 900, tracking: -0.01, size: 75, minSize: 48, maxLines: 2, wrapSize: 56, wrapLines: 4, maxWidth: 760, lineHeight: 1.2, maxHeight: 300 };
const WINDOW_NAME = { weight: 700, size: 27, minSize: 20, maxLines: 1, maxWidth: 520, lineHeight: 32 / 27, maxHeight: 40 };
const WINDOW_BADGE = { weight: 900, size: 65, minSize: 36, maxLines: 1, maxWidth: 640, lineHeight: 1.2, maxHeight: 90 };
const LIGHTS = ['#ff5e57', '#ffbb2e', '#38c149'];

function drawWindow(ctx, input) {
  const centerX = input.width / 2;
  const slack = drawPhoto(ctx, input, fullCanvas(input), 'cover');
  const title = fitText(ctx, input.title, WINDOW_TITLE);
  const name = fitText(ctx, input.fileName, WINDOW_NAME);
  const badge = fitText(ctx, input.badge, WINDOW_BADGE);
  const left = 125;
  const width = 829;
  const top = Math.max(72, input.safeTop - 120);
  const content = Math.max(254, title ? title.lines.length * title.pitch + 74 : 0);
  const bottom = top + 50 + content;
  drawEffect(ctx, input, { clear: [{ x: centerX, y: (top + bottom) / 2, rx: 560, ry: (bottom - top) / 2 + 90 }] });
  const sticker = drawSticker(ctx, input, { left: 30, bottom: input.safeTop + input.frameHeight - 30, size: 340 });
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(left, top, width, bottom - top, [21, 21, 30, 30]);
  ctx.fill();
  ctx.fillStyle = '#eaeaea';
  ctx.beginPath();
  ctx.roundRect(left, top, width, 50, [21, 21, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 1;
  LIGHTS.forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(left + 29.5 + index * 41, top + 29.5, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.textAlign = 'center';
  if (name) drawLines(ctx, name, centerX, top + 28, '#3d3d3d');
  if (title) {
    drawLines(ctx, title, centerX, top + 50 + content / 2 - ((title.lines.length - 1) * title.pitch) / 2, '#000000');
  }
  if (badge) {
    const right = 988;
    const badgeWidth = Math.max(badge.width + 82, 160);
    const y = bottom - 23;
    ctx.fillStyle = '#0c85fc';
    ctx.beginPath();
    ctx.roundRect(right - badgeWidth, y, badgeWidth, 111, 100);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(right - 26, y + 52);
    ctx.quadraticCurveTo(right - 4, y + 96, right + 46, y + 111);
    ctx.quadraticCurveTo(right - 4, y + 116, right - 62, y + 104);
    ctx.fill();
    ctx.textAlign = 'center';
    drawLines(ctx, badge, right - badgeWidth / 2, y + 56, '#ffffff');
  }
  return { slack, sticker, bubbles: [] };
}

function blurRegion(ctx, { x, y, width, height }) {
  const scale = ctx.getTransform().a;
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  const resize = (source, w, h) => {
    const target = make(w, h);
    const context = target.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, target.width, target.height);
    return target;
  };
  const margin = 40;
  const region = make((width + margin * 2) * scale, (height + margin * 2) * scale);
  region.getContext('2d').drawImage(
    ctx.canvas,
    (x - margin) * scale, (y - margin) * scale, (width + margin * 2) * scale, (height + margin * 2) * scale,
    0, 0, region.width, region.height,
  );
  const sizes = [2, 4, 8, 16].map((factor) => [region.width / factor, region.height / factor]);
  const small = sizes.reduce((source, [w, h]) => resize(source, w, h), region);
  const restored = sizes.slice(0, -1).reverse().reduce((source, [w, h]) => resize(source, w, h), small);
  ctx.drawImage(restored, x - margin, y - margin, width + margin * 2, height + margin * 2);
}

function drawCalendar(ctx, x, y) {
  ctx.beginPath();
  ctx.roundRect(x + 7, y + 9, 28, 26, 5);
  ctx.moveTo(x + 7, y + 18);
  ctx.lineTo(x + 35, y + 18);
  ctx.moveTo(x + 15, y + 5);
  ctx.lineTo(x + 15, y + 12);
  ctx.moveTo(x + 27, y + 5);
  ctx.lineTo(x + 27, y + 12);
  ctx.stroke();
}

function drawPin(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x + 21, y + 38);
  ctx.bezierCurveTo(x + 12, y + 31, x + 7, y + 25, x + 7, y + 20);
  ctx.bezierCurveTo(x + 7, y + 1, x + 35, y + 1, x + 35, y + 20);
  ctx.bezierCurveTo(x + 35, y + 25, x + 30, y + 31, x + 21, y + 38);
  ctx.closePath();
  ctx.moveTo(x + 26, y + 19);
  ctx.arc(x + 21, y + 19, 5, 0, Math.PI * 2);
  ctx.stroke();
}

const EVENT_LABEL = { nudge: FIGMA_NUDGE, weight: 500, tracking: -0.6 / 28, size: 28, minSize: 22, maxLines: 1, maxWidth: 390, lineHeight: 34 / 28, maxHeight: 40 };
const EVENT_NAME = { nudge: FIGMA_NUDGE, weight: 700, tracking: -0.6 / 56, size: 56, minSize: 40, maxLines: 2, maxWidth: 840, lineHeight: 67 / 56, maxHeight: 210 };
const EVENT_ROW = { nudge: FIGMA_NUDGE, weight: 400, tracking: -0.6 / 32, size: 32, minSize: 26, maxLines: 3, maxWidth: 782, lineHeight: 45 / 32, maxHeight: 200 };

function drawEventCard(ctx, input) {
  const slack = drawPhoto(ctx, input, fullCanvas(input), 'cover');
  const region = fitText(ctx, input.eventRegion, EVENT_LABEL);
  const kind = fitText(ctx, input.eventKind, EVENT_LABEL);
  const name = fitText(ctx, input.eventName, EVENT_NAME);
  const rows = [
    { fitted: fitText(ctx, input.period, EVENT_ROW), icon: drawCalendar },
    { fitted: fitText(ctx, input.place, EVENT_ROW), icon: drawPin },
  ].filter((row) => row.fitted);
  const heads = [
    (region || kind) && 34,
    name && name.lines.length * name.pitch,
  ].filter(Boolean);
  const headHeight = heads.reduce((sum, value) => sum + value, 0) + (heads.length > 1 ? 10 : 0);
  const rowsHeight = rows.reduce((sum, row) => sum + row.fitted.lines.length * row.fitted.pitch, 0) + Math.max(rows.length - 1, 0) * 7;
  if (!headHeight && !rowsHeight) return { slack, sticker: null, bubbles: [] };
  const height = 84 + headHeight + rowsHeight + (headHeight && rowsHeight ? 20 : 0);
  const card = { x: 72, y: input.safeTop + input.frameHeight - 80 - height, width: 936, height };
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(card.x, card.y, card.width, card.height, 46);
  ctx.clip();
  blurRegion(ctx, card);
  ctx.fillStyle = 'rgba(83, 83, 83, 0.5)';
  ctx.fillRect(card.x, card.y, card.width, card.height);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(card.x + 1.5, card.y + 1.5, card.width - 3, card.height - 3, 44.5);
  ctx.stroke();

  let y = card.y + 42;
  ctx.textAlign = 'left';
  if (region || kind) {
    let x = 120;
    if (region) {
      drawLines(ctx, region, x, y + 17, '#ffffff');
      x += region.width + 16;
    }
    if (region && kind) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillRect(x - 1, y + 7, 2, 20);
      x += 16;
    }
    if (kind) drawLines(ctx, kind, x, y + 17, '#ffffff');
    y += 34 + (name ? 10 : 0);
  }
  if (name) {
    drawLines(ctx, name, 120, y + name.pitch / 2, '#ffffff');
    y += name.lines.length * name.pitch;
  }
  if (headHeight && rowsHeight) y += 20;
  rows.forEach(({ fitted, icon }) => {
    const rowHeight = fitted.lines.length * fitted.pitch;
    drawLines(ctx, fitted, 178, y + fitted.pitch / 2, '#ffffff');
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    icon(ctx, 120, y + (rowHeight - 42) / 2);
    y += rowHeight + 7;
  });
  return { slack, sticker: null, bubbles: [] };
}

const GOODS_NAME = { nudge: FIGMA_NUDGE, weight: 700, tracking: -0.6 / 32, size: 32, minSize: 24, maxLines: 2, maxWidth: 820, lineHeight: 38 / 32, maxHeight: 90 };
const GOODS_DETAIL = { nudge: FIGMA_NUDGE, weight: 700, tracking: -0.6 / 27, size: 27, minSize: 22, maxLines: 4, maxWidth: 820, lineHeight: 38 / 27, maxHeight: 200 };
const GOODS_SOURCE = { nudge: FIGMA_NUDGE, weight: 400, tracking: -0.6 / 20, size: 20, minSize: 16, maxLines: 1, maxWidth: 800, lineHeight: 1.2, maxHeight: 30 };

function drawGoods(ctx, input) {
  const centerX = input.width / 2;
  const frameBottom = input.safeTop + input.frameHeight;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, input.width, input.height);
  const slack = input.photo ? drawPhoto(ctx, input, fullCanvas(input), 'contain') : drawPhoto(ctx, input, fullCanvas(input), 'cover');
  const name = fitText(ctx, input.goodsName, GOODS_NAME);
  const detail = fitText(ctx, input.goodsDetail, GOODS_DETAIL);
  const source = fitText(ctx, input.goodsSource, GOODS_SOURCE);
  const nameHeight = name ? name.lines.length * name.pitch : 0;
  const detailHeight = detail ? detail.lines.length * detail.pitch : 0;
  if (name || detail) {
    const width = Math.max(572, (name?.width ?? 0) + 120, (detail?.width ?? 0) + 120);
    const height = 60 + nameHeight + detailHeight + (name && detail ? 14 : 0);
    const top = frameBottom - 120 - height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(centerX - width / 2, top, width, height);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.strokeRect(centerX - width / 2 + 1.5, top + 1.5, width - 3, height - 3);
    ctx.textAlign = 'center';
    if (name) drawLines(ctx, name, centerX, top + 30 + name.pitch / 2, '#000000');
    if (detail) drawLines(ctx, detail, centerX, top + 30 + nameHeight + (name ? 14 : 0) + detail.pitch / 2, '#000000');
  }
  ctx.textAlign = 'left';
  if (source) drawLines(ctx, source, 28, frameBottom - 40, '#808080');
  drawLogo(ctx, input.logo, BRAND_GREEN, 982, frameBottom - 44, 120);
  return { slack, sticker: null, bubbles: [] };
}

const FOLLOW_QUESTION = { nudge: FIGMA_NUDGE, weight: 600, tracking: -0.6 / 40, size: 40, minSize: 30, maxLines: 2, maxWidth: 936, lineHeight: 54 / 40, maxHeight: 110 };
const FOLLOW_SLOGAN = { nudge: FIGMA_NUDGE, weight: 700, tracking: -0.6 / 50, size: 50, minSize: 36, maxLines: 2, maxWidth: 936, lineHeight: 68 / 50, maxHeight: 140 };
const FOLLOW_NOTE = { nudge: FIGMA_NUDGE, weight: 400, tracking: -0.6 / 40, size: 40, minSize: 30, maxLines: 1, maxWidth: 936, lineHeight: 54 / 40, maxHeight: 60 };
const FOLLOW_BUTTON = { nudge: FIGMA_NUDGE, weight: 700, tracking: -0.6 / 48, size: 48, minSize: 32, maxLines: 1, maxWidth: 560, lineHeight: 65 / 48, maxHeight: 70 };

function drawFollow(ctx, input) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, input.width, input.height);
  const slack = input.photo ? drawPhoto(ctx, input, fullCanvas(input), 'cover') : { x: 0, y: 0 };
  ctx.fillStyle = 'rgba(36, 37, 39, 0.7)';
  ctx.fillRect(0, 0, input.width, input.height);
  const scale = input.frameHeight / SAFE_HEIGHT;
  ctx.save();
  ctx.translate((input.width / 2) * (1 - scale), input.safeTop);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  const question = fitText(ctx, input.followQuestion, FOLLOW_QUESTION);
  if (question) drawLines(ctx, question, 540, 179 - (question.lines.length - 1) * question.pitch, '#ffffff');
  WORDMARK.forEach(([x, y, accent, path]) => {
    ctx.save();
    ctx.translate(320 + x, 238 + y);
    ctx.fillStyle = accent ? '#5bbd6a' : '#ffffff';
    ctx.fill(new Path2D(path));
    ctx.restore();
  });
  ctx.save();
  ctx.beginPath();
  ctx.arc(540, 552, 132, 0, Math.PI * 2);
  ctx.fillStyle = BRAND_GREEN;
  ctx.fill();
  ctx.clip();
  if (input.sticker) {
    const width = 206;
    ctx.drawImage(input.sticker, 540 - width / 2, 462, width, (width * input.sticker.height) / input.sticker.width);
  }
  ctx.restore();
  const button = fitText(ctx, input.followButton, FOLLOW_BUTTON);
  if (button) {
    const width = Math.max(224, button.width + 100);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(540 - width / 2, 744, width, 81, 16);
    ctx.fill();
    drawLines(ctx, button, 540, 785, BRAND_GREEN);
    ctx.save();
    ctx.translate(574 + width / 2, 838);
    ctx.rotate(-0.762);
    setFont(ctx, 700, 128);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = 10 * ctx.getTransform().a;
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText('👆', 0, 0);
    ctx.restore();
  }
  const slogan = fitText(ctx, input.followSlogan, FOLLOW_SLOGAN);
  if (slogan) drawLines(ctx, slogan, 540, 1013, '#ffffff');
  const note = fitText(ctx, input.followNote, FOLLOW_NOTE);
  if (note) drawLines(ctx, note, 540, slogan ? 1013 + (slogan.lines.length - 1) * slogan.pitch + 89 : 1013, '#ffffff');
  ctx.restore();
  return { slack, sticker: null, bubbles: [] };
}

function drawImageOnly(ctx, input) {
  ctx.fillStyle = input.color;
  ctx.fillRect(0, 0, input.width, input.height);
  const slack = drawPhoto(ctx, input, fullCanvas(input), input.photo ? input.tone : 'cover');
  return { slack, sticker: null, bubbles: [] };
}

export const FIELDS = {
  title: { label: '제목', rows: 2, maxLength: 100, placeholder: '팝업 가고 싶다. 글자만\n봐도 그런 생각이 들어.', help: '줄바꿈은 그대로 반영됩니다' },
  subtitle: { label: '부제목', maxLength: 60, placeholder: '12월 <푸른상자> 팝업 스토어' },
  fileName: { label: '창 파일 이름', maxLength: 30, value: '팝업후기.jpg' },
  badge: { label: '파란 말풍선', maxLength: 20, value: '팝업 후기' },
  eventRegion: { label: '지역', maxLength: 20, placeholder: '홍대' },
  eventKind: { label: '행사 종류', maxLength: 20, placeholder: '팝업 스토어' },
  eventName: { label: '행사 이름', maxLength: 60, placeholder: '푸른상자 팝업 스토어' },
  period: { label: '기간', rows: 1, maxLength: 120, placeholder: '2027.02.06 ~ 2027.03.29' },
  place: { label: '장소', rows: 1, maxLength: 100, placeholder: '서울 마포구, 푸른빌딩 3층' },
  goodsName: { label: '굿즈 이름', maxLength: 40, placeholder: 'A상 푸른상자 피규어' },
  goodsDetail: { label: '설명', rows: 2, maxLength: 100, placeholder: '전 1종\n사이즈: 약 16cm' },
  goodsSource: { label: '출처', maxLength: 40, placeholder: '@official' },
  followQuestion: { label: '윗줄 질문', maxLength: 50, value: '내 취향의 덕질 스팟을 찾고 있다면?' },
  followButton: { label: '버튼', maxLength: 12, value: '팔로우' },
  followSlogan: { label: '아래 문구', rows: 2, maxLength: 80, value: '당당한 오타쿠가 되!\n작고 소중한 덕질 이벤트 큐레이션🌳' },
  followNote: { label: '마지막 줄', maxLength: 50, value: '‘moree’ 팝업 지도 앱 출시!' },
};

export const TEMPLATES = [
  {
    id: 'image',
    name: '이미지만',
    description: '글자와 로고 없이 올린 이미지 그대로',
    ratio: ORIGINAL,
    defaults: { color: '#FFFFFF', tone: 'contain' },
    tones: { label: '맞춤', options: [{ value: 'contain', label: '전체 보이기' }, { value: 'cover', label: '꽉 채우기' }] },
    fields: [],
    nameField: 'eventName',
    controls: ['color'],
    panels: [],
    draw: drawImageOnly,
  },
  {
    id: 'bottom-dark',
    name: '하단 제목',
    description: '사진 아래 왼쪽에 큰 제목, 흰 글자 또는 검은 글자',
    defaults: { color: '#000000', tone: 'white', extraPos: { x: 0.8, y: 0.49 }, shortExtraPos: { x: 0.78, y: 0.27 } },
    tones: { label: '글자 색', options: [{ value: 'white', label: '흰 글자' }, { value: 'black', label: '검은 글자' }] },
    controls: ['icon'],
    tailToggle: true,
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
    tailToggle: true,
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
    tailToggle: true,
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
  {
    id: 'review',
    name: '후기형',
    description: '초록 띠 부제목과 흰 테두리 제목의 릴스 표지',
    ratio: 'reel',
    defaults: { color: '#000000', tone: 'black' },
    tones: { label: '제목 색', options: [{ value: 'black', label: '검정' }, { value: 'green', label: '초록' }] },
    controls: [],
    panels: ['sticker', 'effect'],
    draw: drawReview,
  },
  {
    id: 'window',
    name: '창 모양',
    description: '컴퓨터 창에 제목, 파란 말풍선을 붙인 릴스 표지',
    ratio: 'reel',
    defaults: { color: '#000000' },
    fields: ['title', 'fileName', 'badge'],
    controls: [],
    panels: ['sticker', 'effect'],
    draw: drawWindow,
  },
  {
    id: 'event',
    name: '행사 정보',
    description: '사진 위 흐린 카드에 지역, 이름, 기간, 장소',
    group: '본문',
    ratio: 'feed',
    defaults: { color: '#000000' },
    fields: ['eventRegion', 'eventKind', 'eventName', 'period', 'place'],
    nameField: 'eventName',
    controls: [],
    panels: [],
    draw: drawEventCard,
  },
  {
    id: 'goods',
    name: '굿즈 소개',
    description: '흰 배경 사진에 상자 설명, 초록 로고와 출처',
    group: '본문',
    ratio: 'feed',
    defaults: { color: '#000000' },
    fields: ['goodsName', 'goodsDetail', 'goodsSource'],
    nameField: 'goodsName',
    controls: [],
    panels: [],
    draw: drawGoods,
  },
  {
    id: 'follow',
    name: '팔로우 안내',
    description: '마지막 장에 붙이는 팔로우 안내',
    group: '본문',
    ratio: 'feed',
    defaults: { color: '#000000', sticker: 'waiting' },
    fields: ['followQuestion', 'followButton', 'followSlogan', 'followNote'],
    nameField: 'followButton',
    controls: [],
    panels: ['sticker'],
    photoOptional: true,
    draw: drawFollow,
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
  const base = (short ? defaults.shortExtraPos : null) ?? defaults.extraPos ?? null;
  const chips = input.chips.map((chip, index) => ({ ...chip, pos: chip.pos ?? chipSpot(base, index) }));
  return draw(ctx, { ...input, ...frame, chips });
}
