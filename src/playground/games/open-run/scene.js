import { CHECKPOINT_UNITS, OBSTACLES, PLAYER_X, UNITS_PER_METER, viewWidthAt } from './engine';
import { INK, circle, drawScenery, label, poly } from './scenery';
import { drawGate, drawObstacle, drawStick } from './obstacles';
import { themeOf } from './themes';
import { buzz } from './sound';

const HEIGHT = 64;
const MAX_PARTICLES = 90;
const MAX_POPS = 16;
const NEAR_SHOUTS = ['아슬아슬!', '스쳤다!', '성덕의 감!', '이게 덕력!'];
const DOUBLE_SHOUTS = ['얍!', '한 번 더!'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const createScene = ({ sound, calm }) => {
  let particles = [];
  let pops = [];
  let flyers = [];
  let lines = [];
  let clock = 0;
  let view = 0;
  let checkpoints = 0;
  let fade = 1;
  let shake = 0;
  let squash = 0;
  let squashSpeed = 0;
  let spin = 1;
  let phase = 0;
  let trail = [];
  let wreck = null;
  let footfall = 0;

  const emit = (count, make) => {
    if (calm) count = Math.ceil(count / 3);
    for (let i = 0; i < count; i += 1) particles.push({ age: 0, vx: 0, vy: 0, g: 0, ...make(i) });
    if (particles.length > MAX_PARTICLES) particles = particles.slice(-MAX_PARTICLES);
  };

  const pop = (text, x, y, { size = 20, color = '#fff', life = 0.8 } = {}) => {
    pops.push({ text, x, y, size, color, life, age: 0 });
    if (pops.length > MAX_POPS) pops.shift();
  };

  const dust = (y, count, spread) =>
    emit(count, () => ({
      kind: 'dust',
      x: PLAYER_X - 8 + Math.random() * 16,
      y: y + 3,
      vx: -40 - Math.random() * spread,
      vy: Math.random() * 50,
      size: 3 + Math.random() * 4,
      life: 0.3 + Math.random() * 0.2,
    }));

  const burst = (x, y, count, colors) =>
    emit(count, () => {
      const angle = Math.random() * Math.PI * 2;
      const force = 60 + Math.random() * 220;
      return {
        kind: 'star',
        x,
        y,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force,
        g: 320,
        size: 3 + Math.random() * 5,
        color: pick(colors),
        life: 0.35 + Math.random() * 0.35,
      };
    });

  const reset = () => {
    particles = [];
    pops = [];
    flyers = [];
    trail = [];
    wreck = null;
    view = 0;
    checkpoints = 0;
    fade = 1;
    shake = 0;
    squash = 0;
    squashSpeed = 0;
    spin = 1;
  };

  const fling = (obstacle, run) => {
    flyers.push({
      obstacle,
      x: obstacle.x - run.dist + PLAYER_X,
      y: 0,
      vx: 240 + Math.random() * 180,
      vy: 420 + Math.random() * 200,
      angle: 0,
      age: 0,
    });
    if (flyers.length > 8) flyers.shift();
  };

  const HANDLERS = {
    jump: (event, run) => {
      squash = 0.26;
      sound.jump();
      dust(run.player.y, 6, 90);
    },
    double: (event, run) => {
      squash = 0.2;
      spin = 0;
      sound.double();
      burst(PLAYER_X, run.player.y + 6, 8, ['#fff', '#8fe3ff']);
      if (Math.random() < 0.3) pop(pick(DOUBLE_SHOUTS), PLAYER_X + 46, run.player.y + 60, { size: 18 });
    },
    land: () => {
      squash = -0.3;
      shake = Math.max(shake, 1.5);
      sound.land();
      dust(0, 9, 140);
    },
    step: (event, run) => {
      pop('+1', PLAYER_X - 30 - (event.steps % 3) * 7, run.player.y + 20 + (event.steps % 2) * 10, {
        size: 13,
        color: '#b6ffcd',
        life: 0.4,
      });
    },
    stick: (event, run) => {
      sound.stick(event.streak);
      burst(event.item.x - run.dist + PLAYER_X, event.item.y, 5, ['#ffe14d', '#fff', '#00b050']);
      if (event.streak === 5) pop('영업 성공!', PLAYER_X + 70, 150, { size: 22, color: '#ffe14d' });
      if (event.streak === 10) pop('각성 직전…!', PLAYER_X + 70, 150, { size: 22, color: '#ffb3d1' });
    },
    streakLost: () => pop('덕력 끊김…', PLAYER_X + 30, 96, { size: 15, color: '#d8d8e8' }),
    near: (event, run) => {
      sound.near();
      buzz(15);
      shake = Math.max(shake, 2);
      pop(pick(NEAR_SHOUTS), PLAYER_X + 58, run.player.y + 92, { size: 24, color: '#ffe14d' });
      pop(`+${event.bonus}`, PLAYER_X + 58, run.player.y + 66, { size: 18 });
    },
    knock: (event, run) => {
      sound.knock();
      shake = Math.max(shake, 4);
      fling(event.obstacle, run);
      burst(event.obstacle.x - run.dist + PLAYER_X, 24, 8, ['#fff', '#ffe14d', '#ff8fab']);
      if (event.bonus) pop(`+${event.bonus}`, PLAYER_X + 50, 90, { size: 18 });
    },
    fever: () => {
      sound.fever();
      buzz([30, 40, 30]);
      burst(PLAYER_X, 40, 24, ['#ff4d6d', '#ffe14d', '#00b050', '#4cc9f0']);
    },
    feverEnd: () => pop('휴덕 타임… 후', PLAYER_X + 60, 120, { size: 18 }),
    checkpoint: (event) => {
      sound.checkpoint();
      buzz(25);
      pop(`+${event.bonus}`, PLAYER_X + 70, 170, { size: 24, color: '#b6ffcd', life: 1.1 });
      emit(30, () => ({
        kind: 'confetti',
        x: Math.random() * 400,
        y: 260 + Math.random() * 120,
        vx: -60 + Math.random() * 40,
        vy: -40 - Math.random() * 60,
        g: 60,
        size: 4 + Math.random() * 4,
        color: pick(['#ff4d6d', '#ffe14d', '#00b050', '#4cc9f0', '#c58bff']),
        life: 1.4,
      }));
    },
    crash: (event, run) => {
      sound.crash();
      buzz([60, 30, 60]);
      shake = 12;
      wreck = { x: PLAYER_X, y: run.player.y + 2, vx: -110, vy: 430, angle: 0 };
      burst(PLAYER_X + 14, run.player.y + 30, 18, ['#fff', '#ffe14d', '#ff4d6d']);
      pop('쾅!', PLAYER_X + 52, run.player.y + 86, { size: 44, color: '#ff4d6d', life: 1.2 });
    },
  };

  const handle = (event, run) => HANDLERS[event.type]?.(event, run);

  const update = (dt, run, moving) => {
    const speed = moving ? run.speed : 0;
    clock += dt;
    const target = viewWidthAt(run.speed / (run.fever > 0 ? 1.7 : 1));
    view = view ? view + (target - view) * Math.min(1, dt * 2) : target;
    if (run.checkpoints !== checkpoints) {
      checkpoints = run.checkpoints;
      fade = 0;
    }
    fade = Math.min(1, fade + dt / 0.9);
    shake *= Math.exp(-dt * 11);
    squashSpeed += (-squash * 420 - squashSpeed * 22) * dt;
    squash += squashSpeed * dt;
    spin = Math.min(1, spin + dt / 0.36);

    if (moving) {
      phase += dt * Math.min(7.5, speed / 44) * Math.PI;
      const beat = Math.floor(phase / Math.PI);
      if (beat !== footfall) {
        footfall = beat;
        if (run.player.y <= 0) dust(0, 2, 60);
      }
      trail.push({ y: run.player.y, age: 0 });
      if (trail.length > 24) trail.shift();
    }
    for (const point of trail) point.age += dt;

    for (const p of particles) {
      p.age += dt;
      p.vy -= p.g * dt;
      p.x += (p.vx - (p.kind === 'dust' ? speed * 0.5 : 0)) * dt;
      p.y += p.vy * dt;
    }
    particles = particles.filter((p) => p.age < p.life);
    for (const p of pops) {
      p.age += dt;
      p.y += 46 * dt;
    }
    pops = pops.filter((p) => p.age < p.life);
    for (const f of flyers) {
      f.age += dt;
      f.vy -= 1500 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.angle += 9 * dt;
    }
    flyers = flyers.filter((f) => f.age < 0.9);
    if (wreck) {
      wreck.vy -= 1500 * dt;
      wreck.x += wreck.vx * dt;
      wreck.y += wreck.vy * dt;
      wreck.angle -= 8 * dt;
      if (wreck.y < 10 && wreck.vy < 0) {
        wreck.y = 10;
        wreck.vy *= -0.35;
        wreck.vx *= 0.4;
        if (Math.abs(wreck.vy) < 80) {
          wreck.vy = 0;
          wreck.vx = 0;
          wreck.angle = -Math.PI / 2;
        } else {
          wreck.angle *= 0.9;
        }
      }
    }

    if (calm || speed < 300) {
      lines = [];
    } else {
      const wanted = run.fever > 0 ? 20 : Math.min(14, Math.floor((speed - 300) / 30) + 3);
      while (lines.length < wanted) {
        lines.push({ x: view + Math.random() * view, y: 6 + Math.random() * 330, len: 30 + Math.random() * 70 });
      }
      lines.length = wanted;
      for (const line of lines) {
        line.x -= speed * 2 * dt;
        if (line.x + line.len < 0) {
          line.x = view + Math.random() * 120;
          line.y = 6 + Math.random() * 330;
        }
      }
    }
  };

  const drawRunner = (ctx, image, run, moving) => {
    const fever = run.fever > 0;
    const size = fever ? HEIGHT * 1.18 : HEIGHT;
    const ratio = image.naturalWidth ? image.naturalWidth / image.naturalHeight : 0.85;
    const width = size * ratio;
    const grounded = run.player.y <= 0;
    const bob = moving && grounded ? Math.abs(Math.sin(phase)) * 5 : 0;
    const sprite = (x, y, angle, sx, sy) => {
      ctx.save();
      ctx.translate(x, -y);
      ctx.translate(0, -size / 2);
      ctx.rotate(angle);
      ctx.translate(0, size / 2);
      ctx.scale(sx, sy);
      if (image.complete && image.naturalWidth) ctx.drawImage(image, -width / 2, -size + 2, width, size);
      else circle(ctx, 0, -size / 2, size / 2.4, '#b06f3f', 3);
      ctx.restore();
    };

    if (wreck) {
      sprite(wreck.x, wreck.y, wreck.angle, 1, 1);
      if (!wreck.vy) {
        for (let n = 0; n < 3; n += 1) {
          const a = clock * 5 + (n * Math.PI * 2) / 3;
          label(ctx, '★', wreck.x - 24 + Math.cos(a) * 22, -66 + Math.sin(a) * 7, 16, '#ffe14d');
        }
      }
      return;
    }

    ctx.fillStyle = 'rgba(43, 29, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(PLAYER_X, 3, Math.max(8, 25 - run.player.y * 0.09), 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (moving && !calm && (fever || run.speed > 470) && trail.length > 9) {
      for (const [back, alpha] of [[9, 0.14], [4, 0.28]]) {
        const point = trail[trail.length - back];
        ctx.globalAlpha = alpha;
        sprite(PLAYER_X - back * 4.5, point.y, 0.1, 1, 1);
      }
      ctx.globalAlpha = 1;
    }

    if (fever) {
      const hue = (clock * 90) % 360;
      circle(ctx, PLAYER_X, -run.player.y - size / 2, size * 0.66, `hsla(${hue}, 95%, 65%, 0.45)`);
    }

    const rising = grounded ? 0 : Math.max(-0.08, Math.min(0.12, run.player.vy / 4200));
    const stretch = squash + rising + (moving && grounded ? (Math.abs(Math.sin(phase)) - 0.5) * 0.09 : 0);
    const lean = fever ? 0.3 : moving ? 0.13 + Math.sin(phase) * 0.09 : Math.sin(clock * 2.4) * 0.03;
    const idle = moving ? 0 : Math.sin(clock * 4.8) * 0.02;
    const turn = spin < 1 && !calm ? spin * Math.PI * 2 : 0;
    sprite(PLAYER_X, run.player.y + bob, lean + turn, 1 - stretch * 0.7, 1 + stretch + idle);

    if (run.grace > 0 && !fever) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.arc(PLAYER_X, -run.player.y - size / 2, size * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  const draw = (ctx, { width, height, ratio }, run, image, moving) => {
    const scale = width / view;
    const ground = Math.round(height * 0.7);
    const top = ground / scale;
    const bottom = (height - ground) / scale;
    const jitter = calm ? 0 : shake;
    const dx = (Math.random() - 0.5) * jitter;
    const dy = (Math.random() - 0.5) * jitter;
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * dx * scale, ratio * (ground + dy * scale));

    const frame = { dist: run.dist, view, top, bottom, time: calm ? 0 : clock };
    drawScenery(ctx, themeOf(Math.max(0, fade < 1 ? checkpoints - 1 : checkpoints)), frame);
    if (fade < 1) {
      ctx.globalAlpha = fade;
      drawScenery(ctx, themeOf(checkpoints), frame);
      ctx.globalAlpha = 1;
    }

    if (run.fever > 0) {
      ctx.fillStyle = 'rgba(43, 20, 70, 0.16)';
      ctx.fillRect(-20, -top - 20, view + 40, top + 20);
    }

    ctx.lineCap = 'round';
    for (const line of lines) {
      ctx.beginPath();
      ctx.moveTo(line.x, -line.y);
      ctx.lineTo(line.x + line.len, -line.y);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.stroke();
    }

    const next = Math.max(1, Math.round(run.dist / CHECKPOINT_UNITS));
    const gate = next * CHECKPOINT_UNITS - run.dist + PLAYER_X;
    if (gate > -100 && gate < view + 100) drawGate(ctx, gate, (next * CHECKPOINT_UNITS) / UNITS_PER_METER);

    for (const obstacle of run.obstacles) {
      if (obstacle.knocked) continue;
      const x = obstacle.x - run.dist + PLAYER_X;
      if (x > -80 && x < view + 80) drawObstacle(ctx, obstacle, x, { top });
    }

    for (const item of run.items) {
      if (item.taken) continue;
      const x = item.x - run.dist + PLAYER_X;
      if (x > -30 && x < view + 30) drawStick(ctx, x, -item.y - Math.sin(clock * 6 + item.id) * 3, 0.35 + Math.sin(clock * 4 + item.id) * 0.15);
    }

    drawRunner(ctx, image, run, moving);

    for (const f of flyers) {
      if (f.obstacle.kind === 'banner') continue;
      ctx.save();
      ctx.translate(f.x, -f.y);
      const half = OBSTACLES[f.obstacle.kind].top / 2;
      ctx.translate(0, -half);
      ctx.rotate(f.angle);
      ctx.translate(0, half);
      drawObstacle(ctx, f.obstacle, 0, { top });
      ctx.restore();
    }

    for (const p of particles) {
      const rest = 1 - p.age / p.life;
      ctx.globalAlpha = Math.min(1, rest * 1.6);
      if (p.kind === 'dust') circle(ctx, p.x, -p.y, p.size * (1.5 - rest * 0.5), '#fff', 1.5, 'rgba(43, 29, 20, 0.35)');
      else if (p.kind === 'confetti') {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, -p.y, p.size, p.size * (0.4 + Math.abs(Math.sin(p.age * 9))));
      } else {
        const r = p.size * (0.5 + rest);
        poly(ctx, [[p.x, -p.y - r], [p.x + r * 0.35, -p.y - r * 0.35], [p.x + r, -p.y], [p.x + r * 0.35, -p.y + r * 0.35], [p.x, -p.y + r], [p.x - r * 0.35, -p.y + r * 0.35], [p.x - r, -p.y], [p.x - r * 0.35, -p.y - r * 0.35]], p.color, 1.2, INK);
      }
    }
    ctx.globalAlpha = 1;

    for (const p of pops) {
      const rest = 1 - p.age / p.life;
      const bounce = p.age < 0.12 && !calm ? 1 + (0.12 - p.age) * 4 : 1;
      ctx.globalAlpha = Math.min(1, rest * 2.2);
      label(ctx, p.text, p.x, -p.y, p.size * bounce, p.color, INK, Math.max(3, p.size * 0.24));
    }
    ctx.globalAlpha = 1;
  };

  return { reset, handle, update, draw };
};
