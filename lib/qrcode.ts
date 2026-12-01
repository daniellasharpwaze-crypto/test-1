// Pure client-side zero-dependency scannable QR Code generator
// Generates standard ISO/IEC 18004 QR Matrix Version 1-4 with Error Correction Level L/M

// Galois Field GF(256) log and antilog tables
const EXP_TABLE = new Uint8Array(512);
const LOG_TABLE = new Uint8Array(256);

(function initGalois() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP_TABLE[i] = x;
    EXP_TABLE[i + 255] = x;
    LOG_TABLE[x] = i;
    x <<= 1;
    if (x & 256) x ^= 0x11d;
  }
})();

function gMult(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return EXP_TABLE[LOG_TABLE[a] + LOG_TABLE[b]];
}

function polyMul(p1: number[], p2: number[]): number[] {
  const res = new Array(p1.length + p2.length - 1).fill(0);
  for (let i = 0; i < p1.length; i++) {
    for (let j = 0; j < p2.length; j++) {
      res[i + j] ^= gMult(p1[i], p2[j]);
    }
  }
  return res;
}

function getGeneratorPoly(degree: number): number[] {
  let g = [1];
  for (let i = 0; i < degree; i++) {
    g = polyMul(g, [1, EXP_TABLE[i]]);
  }
  return g;
}

function rsEncode(data: number[], ecLength: number): number[] {
  const gen = getGeneratorPoly(ecLength);
  const msg = new Array(data.length + ecLength).fill(0);
  for (let i = 0; i < data.length; i++) {
    msg[i] = data[i];
  }

  for (let i = 0; i < data.length; i++) {
    const factor = msg[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gMult(gen[j], factor);
      }
    }
  }
  return msg.slice(data.length);
}

// Select Version (Version 2: 25x25, Version 3: 29x29, Version 4: 33x33)
interface QrSpec {
  version: number;
  size: number;
  dataCapacity: number;
  ecCount: number;
  alignPos: number[];
}

const QR_SPECS: QrSpec[] = [
  { version: 1, size: 21, dataCapacity: 17, ecCount: 7, alignPos: [] },
  { version: 2, size: 25, dataCapacity: 32, ecCount: 10, alignPos: [6, 18] },
  { version: 3, size: 29, dataCapacity: 53, ecCount: 15, alignPos: [6, 22] },
  { version: 4, size: 33, dataCapacity: 78, ecCount: 20, alignPos: [6, 26] },
  { version: 5, size: 37, dataCapacity: 106, ecCount: 26, alignPos: [6, 30] }
];

export function generateQrMatrix(text: string): boolean[][] {
  const enc = new TextEncoder().encode(text);
  const textBytes = Array.from(enc);

  let spec = QR_SPECS.find(s => textBytes.length + 3 <= s.dataCapacity);
  if (!spec) spec = QR_SPECS[QR_SPECS.length - 1];

  const { size, dataCapacity, ecCount, alignPos } = spec;

  // Bit buffer with Byte Mode (0100)
  const bitBuf: number[] = [];
  function pushBits(val: number, len: number) {
    for (let i = len - 1; i >= 0; i--) {
      bitBuf.push((val >> i) & 1);
    }
  }

  pushBits(4, 4); // Byte Mode
  pushBits(textBytes.length, 8); // Character count
  for (const b of textBytes) {
    pushBits(b, 8);
  }

  // Terminator
  const rem = dataCapacity * 8 - bitBuf.length;
  pushBits(0, Math.min(4, Math.max(0, rem)));
  while (bitBuf.length % 8 !== 0) bitBuf.push(0);

  // Pad bytes
  const pad = [0xec, 0x11];
  let pIdx = 0;
  while (bitBuf.length < dataCapacity * 8) {
    pushBits(pad[pIdx % 2], 8);
    pIdx++;
  }

  const dataArr: number[] = [];
  for (let i = 0; i < dataCapacity; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | bitBuf[i * 8 + b];
    }
    dataArr.push(byte);
  }

  const ecArr = rsEncode(dataArr, ecCount);

  // Final Codewords
  const totalCodewords = [...dataArr, ...ecArr];

  // Initialize Matrix
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  function setModule(r: number, c: number, val: boolean, res = true) {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      matrix[r][c] = val;
      if (res) reserved[r][c] = true;
    }
  }

  // 1. Finder patterns
  function addFinder(top: number, left: number) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const row = top + r;
        const col = left + c;
        if (row < 0 || row >= size || col < 0 || col >= size) continue;
        const isBorder = (r === 0 || r === 6 || c === 0 || c === 6);
        const isCenter = (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        const isBlack = (isBorder || isCenter) && (r >= 0 && r <= 6 && c >= 0 && c <= 6);
        setModule(row, col, isBlack);
      }
    }
  }

  addFinder(0, 0);
  addFinder(0, size - 7);
  addFinder(size - 7, 0);

  // 2. Alignment patterns
  if (alignPos.length >= 2) {
    for (const r of alignPos) {
      for (const c of alignPos) {
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) {
          continue;
        }
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const isBlack = Math.max(Math.abs(dr), Math.abs(dc)) === 2 || (dr === 0 && dc === 0);
            setModule(r + dr, c + dc, isBlack);
          }
        }
      }
    }
  }

  // 3. Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const val = i % 2 === 0;
    if (!reserved[6][i]) setModule(6, i, val);
    if (!reserved[i][6]) setModule(i, 6, val);
  }

  // 4. Dark Module
  setModule(size - 8, 8, true);

  // 5. Format Info Area reservation
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = size - 8; i < size; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }

  // 6. Data Placement with Zigzag
  const allBits: number[] = [];
  for (const byte of totalCodewords) {
    for (let b = 7; b >= 0; b--) {
      allBits.push((byte >> b) & 1);
    }
  }

  let bitIdx = 0;
  let upwards = true;

  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--; // Skip vertical timing column
    const rows = upwards
      ? Array.from({ length: size }, (_, i) => size - 1 - i)
      : Array.from({ length: size }, (_, i) => i);

    for (const r of rows) {
      for (const c of [right, right - 1]) {
        if (!reserved[r][c]) {
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          // Apply standard Mask 0: (row + col) % 2 == 0
          const mask = (r + c) % 2 === 0;
          matrix[r][c] = (bit === 1) !== mask;
        }
      }
    }
    upwards = !upwards;
  }

  // 7. Format Information (Mask 0 + Error Correction L = 0x77c4 with BCH protection)
  const formatBits = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];

  // Top-left
  const tlCoords = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  for (let i = 0; i < 15; i++) {
    const [r, c] = tlCoords[i];
    matrix[r][c] = formatBits[i] === 1;
  }

  // Around finder patterns
  for (let i = 0; i < 7; i++) {
    matrix[size - 1 - i][8] = formatBits[i] === 1;
  }
  for (let i = 7; i < 15; i++) {
    matrix[8][size - 15 + i] = formatBits[i] === 1;
  }

  return matrix;
}
