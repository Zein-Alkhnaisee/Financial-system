/**
 * مولّد QR مدمج (وضع البايتات، تصحيح أخطاء M، الإصدارات 1–10 = حتى 174 بايت) بلا مكتبات خارجية.
 * يكفي لرابط otpauth:// الخاص بتطبيقات المصادقة. المخرجات: مصفوفة وحدات (true = داكن).
 */

// [بيانات, ECC لكل كتلة, كتل المجموعة 1, بيانات كتلتها, كتل المجموعة 2, بيانات كتلتها]
const EC_M: Array<number[] | null> = [
  null,
  [16, 10, 1, 16, 0, 0],
  [28, 16, 1, 28, 0, 0],
  [44, 26, 1, 44, 0, 0],
  [64, 18, 2, 32, 0, 0],
  [86, 24, 2, 43, 0, 0],
  [108, 16, 4, 27, 0, 0],
  [124, 18, 4, 31, 0, 0],
  [154, 22, 2, 38, 2, 39],
  [182, 22, 3, 36, 2, 37],
  [216, 26, 4, 43, 1, 44],
];
const ALIGN: number[][] = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const EXP = new Array<number>(512);
const LOG = new Array<number>(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();
const gfMul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

function reedSolomon(data: number[], eccLen: number): number[] {
  let gen = [1];
  for (let i = 0; i < eccLen; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    gen.forEach((c, j) => {
      next[j] ^= c;
      next[j + 1] ^= gfMul(c, EXP[i]);
    });
    gen = next;
  }
  const rem = new Array<number>(eccLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem.shift()!;
    rem.push(0);
    gen.slice(1).forEach((c, i) => {
      rem[i] ^= gfMul(c, factor);
    });
  }
  return rem;
}

function encodeData(bytes: number[]): { version: number; codewords: number[] } {
  let version = 1;
  const countBits = () => (version < 10 ? 8 : 16);
  while (version <= 10 && 4 + countBits() + 8 * bytes.length > EC_M[version]![0] * 8) version++;
  if (version > 10) throw new Error('qr-data-too-long');
  const capacity = EC_M[version]![0];
  const bits: number[] = [];
  const push = (value: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, countBits());
  bytes.forEach((b) => push(b, 8));
  push(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

  const [, ecc, g1, d1, g2, d2] = EC_M[version]!;
  const blocks: number[][] = [];
  let offset = 0;
  for (let i = 0; i < g1 + g2; i++) {
    const len = i < g1 ? d1 : d2;
    blocks.push(data.slice(offset, offset + len));
    offset += len;
  }
  const eccBlocks = blocks.map((b) => reedSolomon(b, ecc));
  const out: number[] = [];
  for (let i = 0; i < Math.max(d1, d2); i++) blocks.forEach((b) => i < b.length && out.push(b[i]));
  for (let i = 0; i < ecc; i++) eccBlocks.forEach((b) => out.push(b[i]));
  return { version, codewords: out };
}

const MASKS: Array<(r: number, c: number) => boolean> = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0,
];

function penalty(m: boolean[][]): number {
  const n = m.length;
  let score = 0;
  const lines: string[] = [];
  for (let i = 0; i < n; i++) {
    lines.push(m[i].map((v) => (v ? '1' : '0')).join(''));
    lines.push(m.map((row) => (row[i] ? '1' : '0')).join(''));
  }
  for (const line of lines) {
    for (const run of line.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
    for (const pat of ['10111010000', '00001011101']) {
      for (let at = line.indexOf(pat); at !== -1; at = line.indexOf(pat, at + 1)) score += 40;
    }
  }
  let dark = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (m[r][c]) dark++;
      if (r < n - 1 && c < n - 1 && m[r][c] === m[r + 1][c] && m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c + 1]) score += 3;
    }
  }
  return score + (Math.ceil(Math.abs(dark * 20 - n * n * 10) / (n * n)) - 1) * 10;
}

export function encodeQr(text: string): boolean[][] {
  const { version, codewords } = encodeData(Array.from(new TextEncoder().encode(text)));
  const size = 17 + 4 * version;
  const base: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fixed: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    base[r][c] = dark;
    fixed[r][c] = true;
  };

  for (let i = 0; i < size; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }
  for (const [cr, cc] of [[3, 3], [3, size - 4], [size - 4, 3]]) {
    for (let dr = -4; dr <= 4; dr++) {
      for (let dc = -4; dc <= 4; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFn(cr + dr, cc + dc, dist !== 2 && dist !== 4);
      }
    }
  }
  const pos = ALIGN[version];
  pos.forEach((r, i) => {
    pos.forEach((c, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) return;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) setFn(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    });
  });

  const drawFormat = (m: boolean[][], mask: number, reserveOnly = false) => {
    let rem = mask; // مستوى التصحيح M = 00
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((mask << 10) | rem) ^ 0x5412;
    const bit = (i: number) => (reserveOnly ? false : ((bits >>> i) & 1) === 1);
    const put = (r: number, c: number, v: boolean) => {
      m[r][c] = v;
      fixed[r][c] = true;
    };
    for (let i = 0; i <= 5; i++) put(i, 8, bit(i));
    put(7, 8, bit(6));
    put(8, 8, bit(7));
    put(8, 7, bit(8));
    for (let i = 9; i < 15; i++) put(8, 14 - i, bit(i));
    for (let i = 0; i < 8; i++) put(8, size - 1 - i, bit(i));
    for (let i = 8; i < 15; i++) put(size - 15 + i, 8, bit(i));
    put(size - 8, 8, true);
  };
  drawFormat(base, 0, true);

  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const v = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFn(a, b, v);
      setFn(b, a, v);
    }
  }

  const bitStream: boolean[] = [];
  codewords.forEach((cw) => {
    for (let i = 7; i >= 0; i--) bitStream.push(((cw >>> i) & 1) === 1);
  });
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const r = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fixed[r][c]) base[r][c] = k < bitStream.length ? bitStream[k++] : false;
      }
    }
  }

  let best: boolean[][] = base;
  let bestScore = Infinity;
  MASKS.forEach((fn, mask) => {
    const m = base.map((row, r) => row.map((v, c) => (fixed[r][c] ? v : v !== fn(r, c))));
    drawFormat(m, mask);
    const score = penalty(m);
    if (score < bestScore) {
      bestScore = score;
      best = m;
    }
  });
  return best;
}
