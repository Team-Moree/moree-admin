export const SHOWS = [
  {
    id: 'club', level: '쉬움', name: '몰리 첫 팬미팅', venue: '연남 소극장', art: 'youngest', color: '#00b050',
    rows: 8, cols: 8, count: 1, letters: 4, crowd: 3, sellout: 60000, lag: 250, payMs: 15000, blind: false,
  },
  {
    id: 'arena', level: '보통', name: '몰리 단독 콘서트', venue: '모리 아레나', art: 'mainvocal', color: '#4361ee',
    rows: 10, cols: 10, count: 1, letters: 5, crowd: 9, sellout: 32000, lag: 450, payMs: 12000, blind: false,
  },
  {
    id: 'dome', level: '피켓팅', name: '몰리 월드투어 막콘', venue: '모리 돔', art: 'center', color: '#ff4d6d',
    rows: 12, cols: 10, count: 2, letters: 6, crowd: 21, sellout: 27000, lag: 650, payMs: 10000, blind: true,
  },
];

export const TIERS = {
  vip: { label: 'VIP석', points: 600, color: '#ff5d8f' },
  r: { label: 'R석', points: 450, color: '#8b6bff' },
  s: { label: 'S석', points: 300, color: '#2fa8e8' },
};

export const RECEIVE = ['현장 수령', '배송'];
export const PAYMENT = ['무통장 입금', '카드', '간편결제'];
export const BLIND_MS = 3000;
export const CANCEL_MS = 12000;

const SETTLE_MS = 300;
const EARLY_LOCK_MS = 900;
const TAKEN_LOCK_MS = 900;
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const RANKS = [[850, '덕질의 신'], [720, '고인물'], [600, '성덕'], [480, '덕후'], [360, '입덕'], [1, '입덕 부정기'], [0, '머글']];

export const rankOf = (score) => RANKS.find(([from]) => score >= from)[1];

const createRandom = (seed) => {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = (list, random) => {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
};

export const tierOf = (show, seat) => {
  const depth = Math.floor(seat / show.cols) / show.rows;
  if (depth < 0.25) return 'vip';
  return depth < 0.6 ? 'r' : 's';
};

export const seatName = (show, seat) => `${Math.floor(seat / show.cols) + 1}열 ${(seat % show.cols) + 1}번`;

const runsOf = ({ rows, cols, count }) => {
  const runs = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col + count <= cols; col += 1) {
      runs.push(Array.from({ length: count }, (_, i) => row * cols + col + i));
    }
  }
  return runs;
};

const planSales = (show, openAt, random) => {
  const { rows, cols, sellout } = show;
  const order = Array.from({ length: rows * cols }, (_, seat) => {
    const row = Math.floor(seat / cols) / rows;
    const side = Math.abs((seat % cols) - (cols - 1) / 2) / cols;
    return { seat, wanted: row + side * 0.5 + random() * 1.1 };
  }).sort((a, b) => a.wanted - b.wanted);
  const takenAt = [];
  order.forEach(({ seat }, i) => {
    takenAt[seat] = openAt + 1500 + (sellout - 1500) * ((i + 1) / order.length) ** 1.25;
  });
  return takenAt;
};

const createCaptcha = (length, random) => {
  const letters = shuffle(LETTERS, random);
  return {
    answer: letters.slice(0, length),
    keys: shuffle(letters.slice(0, 12), random),
    tilt: Array.from({ length }, () => ({ turn: random() * 44 - 22, drop: random() * 16 - 8 })),
    lines: Array.from({ length: 5 }, () => [random() * 70, random() * 70]),
    typed: '',
  };
};

export const createLobby = () => ({ phase: 'lobby', fx: [] });

const start = ({ show, seed, at }) => {
  const random = createRandom(seed);
  const openAt = at + 5500 + random() * 3000;
  const takenAt = planSales(show, openAt, random);
  return {
    phase: 'wait',
    enteredAt: at,
    show,
    random,
    openAt,
    takenAt,
    soldAt: Math.max(...runsOf(show).map((run) => Math.min(...run.map((seat) => takenAt[seat])))),
    lockedUntil: 0,
    revealed: [],
    picked: [],
    reaction: null,
    queue: null,
    captcha: createCaptcha(show.letters, random),
    memo: {
      receive: RECEIVE[Math.floor(random() * RECEIVE.length)],
      payment: PAYMENT[Math.floor(random() * PAYMENT.length)],
    },
    form: { receive: null, payment: null, agreed: false },
    drops: null,
    spent: {},
    mistakes: 0,
    result: null,
    fx: [],
  };
};

const enter = (state, phase, at, patch) => ({
  ...state,
  ...patch,
  phase,
  enteredAt: at,
  lockedUntil: 0,
  spent: { ...state.spent, [state.phase]: (state.spent[state.phase] ?? 0) + at - state.enteredAt },
  fx: [...state.fx, { type: phase }],
});

const emit = (state, type, patch) => ({ ...state, ...patch, fx: [...state.fx, { type }] });

const finish = (state, at, won) => {
  const { show, picked, openAt, mistakes, drops } = state;
  const elapsed = at - openAt;
  const tier = won ? tierOf(show, picked[0]) : null;
  const speed = Math.max(0, 1 - elapsed / show.sellout) * 400;
  const score = won ? Math.max(1, Math.round(TIERS[tier].points + speed - mistakes * 20)) : 0;
  return enter(state, 'result', at, { result: { won, tier, elapsed, score, seats: picked, rescued: won && Boolean(drops) } });
};

const planDrops = ({ show, random }, at) =>
  shuffle(runsOf(show), random).slice(0, 6).map((seats, i) => {
    const from = at + 1400 + i * 1700 + random() * 500;
    return { seats, from, to: from + 1250 - i * 80 };
  });

export const isShownTaken = (state, seat, at) => state.revealed.includes(seat) || at >= state.takenAt[seat] + state.show.lag;

export const openDrop = (state, at) => state.drops?.find(({ from, to }) => at >= from && at < to) ?? null;

export const queueLeft = ({ queue }, at) =>
  Math.max(1, Math.ceil(queue.number * Math.max(0, (queue.until - at) / (queue.until - queue.from))));

const advance = (state, at) => {
  switch (state.phase) {
    case 'wait':
    case 'captcha':
    case 'seats':
    case 'queue': {
      if (at >= state.soldAt) {
        return state.drops ? finish(state, at, false) : enter(state, 'cancel', at, { picked: [], drops: planDrops(state, at) });
      }
      if (state.phase === 'queue' && at >= state.queue.until) return enter(state, 'captcha', at);
      if (state.phase === 'seats' && state.picked.some((seat) => isShownTaken(state, seat, at))) {
        return emit(state, 'stolen', { picked: [] });
      }
      return state;
    }
    case 'cancel':
      return at >= state.enteredAt + CANCEL_MS ? finish(state, at, false) : state;
    case 'pay':
      if (at < state.enteredAt + state.show.payMs) return state;
      if (state.drops) return finish(state, at, false);
      return emit(enter(state, 'seats', at, { picked: [] }), 'expired', { mistakes: state.mistakes + 1 });
    default:
      return state;
  }
};

const lineUp = (state, at, extra) => {
  const number = Math.round(40 + state.reaction * state.show.crowd + extra * state.show.crowd);
  return { number, from: at, until: at + 1600 + Math.min(6000, state.reaction * 2.2) + extra };
};

const pickSeat = (state, seat, at) => {
  if (isShownTaken(state, seat, at)) return state;
  const { picked, show } = state;
  if (picked.includes(seat)) return { ...state, picked: picked.filter((other) => other !== seat) };
  const adjacent =
    picked.length < show.count &&
    picked.every((other) => Math.abs(other - seat) === 1 && Math.floor(other / show.cols) === Math.floor(seat / show.cols));
  return emit(state, 'tap', { picked: adjacent ? [...picked, seat].sort((a, b) => a - b) : [seat] });
};

const HANDLERS = {
  wait: {
    reserve: (state, _, at) => {
      if (at < state.lockedUntil) return state;
      if (at < state.openAt) return emit(state, 'early', { lockedUntil: at + EARLY_LOCK_MS, mistakes: state.mistakes + 1 });
      const clicked = { ...state, reaction: at - state.openAt };
      return enter(clicked, 'queue', at, { queue: lineUp(clicked, at, 0) });
    },
  },
  queue: {
    refresh: (state, _, at) => emit(state, 'refresh', { queue: lineUp(state, at, 3000), mistakes: state.mistakes + 1 }),
  },
  captcha: {
    letter: (state, { letter }, at) => {
      const { captcha, show, random } = state;
      const typed = captcha.typed + letter;
      if (typed.length < captcha.answer.length) return emit(state, 'tap', { captcha: { ...captcha, typed } });
      if (typed === captcha.answer.join('')) return enter(state, 'seats', at);
      return emit(state, 'typo', { captcha: createCaptcha(show.letters, random), mistakes: state.mistakes + 1 });
    },
    erase: (state) => ({ ...state, captcha: { ...state.captcha, typed: state.captcha.typed.slice(0, -1) } }),
  },
  seats: {
    seat: (state, { seat }, at) => (at < state.lockedUntil ? state : pickSeat(state, seat, at)),
    confirm: (state, _, at) => {
      const { picked, show, takenAt } = state;
      if (at < state.lockedUntil || picked.length < show.count) return state;
      const gone = picked.filter((seat) => at >= takenAt[seat]);
      if (!gone.length) return enter(state, 'pay', at, { form: { receive: null, payment: null, agreed: false } });
      return emit(state, 'taken', {
        picked: [],
        revealed: [...state.revealed, ...gone],
        lockedUntil: at + TAKEN_LOCK_MS,
        mistakes: state.mistakes + 1,
      });
    },
  },
  cancel: {
    seat: (state, { seat }, at) => {
      const drop = openDrop(state, at);
      if (!drop?.seats.includes(seat)) return state;
      return enter(state, 'pay', at, { picked: drop.seats });
    },
  },
  pay: {
    form: (state, { patch }) => emit(state, 'tap', { form: { ...state.form, ...patch } }),
    pay: (state, _, at) => {
      const { form, memo } = state;
      if (!form.receive || !form.payment || !form.agreed) return emit(state, 'missing');
      if (form.receive !== memo.receive || form.payment !== memo.payment) {
        return emit(state, 'mismatch', { mistakes: state.mistakes + 1 });
      }
      return finish(state, at, true);
    },
  },
};

export const reduce = (previous, event) => {
  if (event.type === 'start') return start(event);
  if (event.type === 'lobby') return createLobby();
  const state = advance(previous.fx.length ? { ...previous, fx: [] } : previous, event.at);
  const handler = HANDLERS[state.phase]?.[event.type];
  if (!handler || (state.phase !== 'cancel' && event.at < state.enteredAt + SETTLE_MS)) return state;
  return handler(state, event, event.at);
};
