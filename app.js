/* QR 메이커 — 무료 QR 코드 생성기
   모든 계산과 이미지 생성은 브라우저 안에서만 수행됩니다.
   외부 라이브러리·CDN 없이 QR 규격(ISO/IEC 18004) 인코더를 직접 구현했습니다. */
'use strict';

/* ============================================================
   1. QR 코드 인코더 (순수 계산 · DOM과 무관)
   ============================================================ */

const QR_EC_LEVELS = ['L', 'M', 'Q', 'H'];
const QR_EC_FORMAT_BITS = { L: 1, M: 0, Q: 3, H: 2 };

/* 버전별 RS 블록 표: QR_RS_TABLE[버전-1][L,M,Q,H] = [[블록 수, 전체 코드워드, 데이터 코드워드], ...] */
const QR_RS_TABLE = [
  /*  1 */ [[[1,26,19]], [[1,26,16]], [[1,26,13]], [[1,26,9]]],
  /*  2 */ [[[1,44,34]], [[1,44,28]], [[1,44,22]], [[1,44,16]]],
  /*  3 */ [[[1,70,55]], [[1,70,44]], [[2,35,17]], [[2,35,13]]],
  /*  4 */ [[[1,100,80]], [[2,50,32]], [[2,50,24]], [[4,25,9]]],
  /*  5 */ [[[1,134,108]], [[2,67,43]], [[2,33,15],[2,34,16]], [[2,33,11],[2,34,12]]],
  /*  6 */ [[[2,86,68]], [[4,43,27]], [[4,43,19]], [[4,43,15]]],
  /*  7 */ [[[2,98,78]], [[4,49,31]], [[2,32,14],[4,33,15]], [[4,39,13],[1,40,14]]],
  /*  8 */ [[[2,121,97]], [[2,60,38],[2,61,39]], [[4,40,18],[2,41,19]], [[4,40,14],[2,41,15]]],
  /*  9 */ [[[2,146,116]], [[3,58,36],[2,59,37]], [[4,36,16],[4,37,17]], [[4,36,12],[4,37,13]]],
  /* 10 */ [[[2,86,68],[2,87,69]], [[4,69,43],[1,70,44]], [[6,43,19],[2,44,20]], [[6,43,15],[2,44,16]]],
  /* 11 */ [[[4,101,81]], [[1,80,50],[4,81,51]], [[4,50,22],[4,51,23]], [[3,36,12],[8,37,13]]],
  /* 12 */ [[[2,116,92],[2,117,93]], [[6,58,36],[2,59,37]], [[4,46,20],[6,47,21]], [[7,42,14],[4,43,15]]],
  /* 13 */ [[[4,133,107]], [[8,59,37],[1,60,38]], [[8,44,20],[4,45,21]], [[12,33,11],[4,34,12]]],
  /* 14 */ [[[3,145,115],[1,146,116]], [[4,64,40],[5,65,41]], [[11,36,16],[5,37,17]], [[11,36,12],[5,37,13]]],
  /* 15 */ [[[5,109,87],[1,110,88]], [[5,65,41],[5,66,42]], [[5,54,24],[7,55,25]], [[11,36,12],[7,37,13]]],
  /* 16 */ [[[5,122,98],[1,123,99]], [[7,73,45],[3,74,46]], [[15,43,19],[2,44,20]], [[3,45,15],[13,46,16]]],
  /* 17 */ [[[1,135,107],[5,136,108]], [[10,74,46],[1,75,47]], [[1,50,22],[15,51,23]], [[2,42,14],[17,43,15]]],
  /* 18 */ [[[5,150,120],[1,151,121]], [[9,69,43],[4,70,44]], [[17,50,22],[1,51,23]], [[2,42,14],[19,43,15]]],
  /* 19 */ [[[3,141,113],[4,142,114]], [[3,70,44],[11,71,45]], [[17,47,21],[4,48,22]], [[9,39,13],[16,40,14]]],
  /* 20 */ [[[3,135,107],[5,136,108]], [[3,67,41],[13,68,42]], [[15,54,24],[5,55,25]], [[15,43,15],[10,44,16]]],
  /* 21 */ [[[4,144,116],[4,145,117]], [[17,68,42]], [[17,50,22],[6,51,23]], [[19,46,16],[6,47,17]]],
  /* 22 */ [[[2,139,111],[7,140,112]], [[17,74,46]], [[7,54,24],[16,55,25]], [[34,37,13]]],
  /* 23 */ [[[4,151,121],[5,152,122]], [[4,75,47],[14,76,48]], [[11,54,24],[14,55,25]], [[16,45,15],[14,46,16]]],
  /* 24 */ [[[6,147,117],[4,148,118]], [[6,73,45],[14,74,46]], [[11,54,24],[16,55,25]], [[30,46,16],[2,47,17]]],
  /* 25 */ [[[8,132,106],[4,133,107]], [[8,75,47],[13,76,48]], [[7,54,24],[22,55,25]], [[22,45,15],[13,46,16]]],
  /* 26 */ [[[10,142,114],[2,143,115]], [[19,74,46],[4,75,47]], [[28,50,22],[6,51,23]], [[33,46,16],[4,47,17]]],
  /* 27 */ [[[8,152,122],[4,153,123]], [[22,73,45],[3,74,46]], [[8,53,23],[26,54,24]], [[12,45,15],[28,46,16]]],
  /* 28 */ [[[3,147,117],[10,148,118]], [[3,73,45],[23,74,46]], [[4,54,24],[31,55,25]], [[11,45,15],[31,46,16]]],
  /* 29 */ [[[7,146,116],[7,147,117]], [[21,73,45],[7,74,46]], [[1,53,23],[37,54,24]], [[19,45,15],[26,46,16]]],
  /* 30 */ [[[5,145,115],[10,146,116]], [[19,75,47],[10,76,48]], [[15,54,24],[25,55,25]], [[23,45,15],[25,46,16]]],
  /* 31 */ [[[13,145,115],[3,146,116]], [[2,74,46],[29,75,47]], [[42,54,24],[1,55,25]], [[23,45,15],[28,46,16]]],
  /* 32 */ [[[17,145,115]], [[10,74,46],[23,75,47]], [[10,54,24],[35,55,25]], [[19,45,15],[35,46,16]]],
  /* 33 */ [[[17,145,115],[1,146,116]], [[14,74,46],[21,75,47]], [[29,54,24],[19,55,25]], [[11,45,15],[46,46,16]]],
  /* 34 */ [[[13,145,115],[6,146,116]], [[14,74,46],[23,75,47]], [[44,54,24],[7,55,25]], [[59,46,16],[1,47,17]]],
  /* 35 */ [[[12,151,121],[7,152,122]], [[12,75,47],[26,76,48]], [[39,54,24],[14,55,25]], [[22,45,15],[41,46,16]]],
  /* 36 */ [[[6,151,121],[14,152,122]], [[6,75,47],[34,76,48]], [[46,54,24],[10,55,25]], [[2,45,15],[64,46,16]]],
  /* 37 */ [[[17,152,122],[4,153,123]], [[29,74,46],[14,75,47]], [[49,54,24],[10,55,25]], [[24,45,15],[46,46,16]]],
  /* 38 */ [[[4,152,122],[18,153,123]], [[13,74,46],[32,75,47]], [[48,54,24],[14,55,25]], [[42,45,15],[32,46,16]]],
  /* 39 */ [[[20,147,117],[4,148,118]], [[40,75,47],[7,76,48]], [[43,54,24],[22,55,25]], [[10,45,15],[67,46,16]]],
  /* 40 */ [[[19,148,118],[6,149,119]], [[18,75,47],[31,76,48]], [[34,54,24],[34,55,25]], [[20,45,15],[61,46,16]]],
];

/* 버전별 정렬 패턴 위치 */
const QR_ALIGN_TABLE = [
  [], [6,18], [6,22], [6,26], [6,30],
  [6,34], [6,22,38], [6,24,42], [6,26,46], [6,28,50],
  [6,30,54], [6,32,58], [6,34,62], [6,26,46,66], [6,26,48,70],
  [6,26,50,74], [6,30,54,78], [6,30,56,82], [6,30,58,86], [6,34,62,90],
  [6,28,50,72,94], [6,26,50,74,98], [6,30,54,78,102], [6,28,54,80,106], [6,32,58,84,110],
  [6,30,58,86,114], [6,34,62,90,118], [6,26,50,74,98,122], [6,30,54,78,102,126], [6,26,52,78,104,130],
  [6,30,56,82,108,134], [6,34,60,86,112,138], [6,30,58,86,114,142], [6,34,62,90,118,146], [6,30,54,78,102,126,150],
  [6,24,50,76,102,128,154], [6,28,54,80,106,132,158], [6,32,58,84,110,136,162], [6,26,54,82,110,138,166], [6,30,58,86,114,142,170],
];

/* ---- UTF-8 ---- */
function utf8Encode(str) {
  const out = [];
  for (let i = 0; i < str.length; i++) {
    let cp = str.codePointAt(i);
    if (cp > 0xFFFF) i++;
    if (cp >= 0xD800 && cp <= 0xDFFF) cp = 0xFFFD; // 짝이 없는 서로게이트
    if (cp < 0x80) {
      out.push(cp);
    } else if (cp < 0x800) {
      out.push(0xC0 | (cp >> 6), 0x80 | (cp & 0x3F));
    } else if (cp < 0x10000) {
      out.push(0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
    } else {
      out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
    }
  }
  return out;
}

/* ---- GF(256) 산술 (Reed-Solomon) ---- */
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11D;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMultiply(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPolynomial(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMultiply(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, eccLength) {
  const gen = rsGeneratorPolynomial(eccLength);
  const res = new Uint8Array(eccLength);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[eccLength - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < eccLength; j++) res[j] ^= gfMultiply(gen[j + 1], factor);
    }
  }
  return Array.from(res);
}

/* ---- BCH (형식 정보·버전 정보) ---- */
function bitLength(value) {
  let n = 0;
  let v = value;
  while (v !== 0) { n++; v >>>= 1; }
  return n;
}

function bchRemainder(data, generator) {
  let d = data << (bitLength(generator) - 1);
  while (bitLength(d) >= bitLength(generator)) {
    d ^= generator << (bitLength(d) - bitLength(generator));
  }
  return d;
}

function formatInfoBits(ecLevel, mask) {
  const data = (QR_EC_FORMAT_BITS[ecLevel] << 3) | mask;
  return ((data << 10) | bchRemainder(data, 0x537)) ^ 0x5412;
}

function versionInfoBits(version) {
  return (version << 12) | bchRemainder(version, 0x1F25);
}

/* ---- 버전 선택 ---- */
function dataCodewordCount(version, levelIndex) {
  const spec = QR_RS_TABLE[version - 1][levelIndex];
  let total = 0;
  for (let i = 0; i < spec.length; i++) total += spec[i][0] * spec[i][2];
  return total;
}

function pickVersion(byteLength, levelIndex) {
  for (let version = 1; version <= 40; version++) {
    const countBits = version < 10 ? 8 : 16;
    const capacityBits = dataCodewordCount(version, levelIndex) * 8;
    if (byteLength * 8 + 4 + countBits <= capacityBits) return version;
  }
  return -1;
}

/** 해당 오류 복원 수준에서 바이트 모드로 담을 수 있는 최대 바이트 수 */
function byteCapacity(version, levelIndex) {
  const countBits = version < 10 ? 8 : 16;
  return Math.floor((dataCodewordCount(version, levelIndex) * 8 - 4 - countBits) / 8);
}

/* ---- 행렬 구성 ---- */
function createMatrix(version) {
  const size = version * 4 + 17;
  const modules = [];
  const reserved = [];
  for (let r = 0; r < size; r++) {
    modules.push(new Uint8Array(size));
    reserved.push(new Uint8Array(size));
  }
  return { size: size, modules: modules, reserved: reserved };
}

function setModule(m, row, col, dark) {
  m.modules[row][col] = dark ? 1 : 0;
  m.reserved[row][col] = 1;
}

function placeFinder(m, row, col) {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = row + r;
      const cc = col + c;
      if (rr < 0 || rr >= m.size || cc < 0 || cc >= m.size) continue;
      const ring = (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
        (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
        (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      setModule(m, rr, cc, ring);
    }
  }
}

function placeTiming(m) {
  for (let i = 8; i < m.size - 8; i++) {
    const dark = i % 2 === 0;
    setModule(m, 6, i, dark);
    setModule(m, i, 6, dark);
  }
}

function placeAlignment(m, version) {
  const positions = QR_ALIGN_TABLE[version - 1];
  if (!positions.length) return;
  for (let a = 0; a < positions.length; a++) {
    for (let b = 0; b < positions.length; b++) {
      const row = positions[a];
      const col = positions[b];
      // 꼭짓점 파인더와 겹치는 자리는 건너뜀
      if ((row <= 8 && col <= 8) || (row <= 8 && col >= m.size - 9) || (row >= m.size - 9 && col <= 8)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setModule(m, row + dr, col + dc, dark);
        }
      }
    }
  }
}

function placeFormatInfo(m, ecLevel, mask) {
  const bits = formatInfoBits(ecLevel, mask);
  const size = m.size;
  for (let i = 0; i < 15; i++) {
    const dark = ((bits >> i) & 1) === 1;
    // 왼쪽 위 복사본
    if (i < 6) setModule(m, i, 8, dark);
    else if (i < 8) setModule(m, i + 1, 8, dark);
    else if (i === 8) setModule(m, 8, 7, dark);
    else setModule(m, 8, 14 - i, dark);
    // 나머지 복사본 (오른쪽 위 가로 · 왼쪽 아래 세로)
    if (i < 8) setModule(m, 8, size - 1 - i, dark);
    else setModule(m, size - 15 + i, 8, dark);
  }
  // 항상 어두운 모듈
  setModule(m, size - 8, 8, true);
}

function placeVersionInfo(m, version) {
  if (version < 7) return;
  const bits = versionInfoBits(version);
  const size = m.size;
  for (let i = 0; i < 18; i++) {
    const dark = ((bits >> i) & 1) === 1;
    const row = Math.floor(i / 3);
    const col = (i % 3) + size - 11;
    setModule(m, row, col, dark);
    setModule(m, col, row, dark);
  }
}

/* ---- 데이터 비트 배치 ---- */
function placeDataBits(m, bits) {
  const size = m.size;
  let index = 0;
  let direction = -1;
  let row = size - 1;

  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--; // 세로 타이밍 패턴 열은 건너뜀
    for (;;) {
      for (let c = 0; c < 2; c++) {
        const cc = col - c;
        if (!m.reserved[row][cc]) {
          let dark = 0;
          if (index < bits.length) {
            dark = bits[index];
            index++;
          }
          m.modules[row][cc] = dark;
        }
      }
      row += direction;
      if (row < 0 || row >= size) {
        row -= direction;
        direction = -direction;
        break;
      }
    }
  }
}

/* ---- 마스크 ---- */
function maskBit(mask, row, col) {
  switch (mask) {
    case 0: return (row + col) % 2 === 0;
    case 1: return row % 2 === 0;
    case 2: return col % 3 === 0;
    case 3: return (row + col) % 3 === 0;
    case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5: return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6: return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    case 7: return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
    default: return false;
  }
}

function applyMask(m, mask) {
  const out = [];
  for (let r = 0; r < m.size; r++) {
    out.push(Uint8Array.from(m.modules[r]));
    for (let c = 0; c < m.size; c++) {
      if (!m.reserved[r][c] && maskBit(mask, r, c)) out[r][c] ^= 1;
    }
  }
  return out;
}

/* ---- 마스크 평가(페널티 점수) ---- */
function penaltyScore(modules) {
  const size = modules.length;
  let score = 0;

  // 규칙 1: 같은 색이 5칸 이상 이어지면 3 + (길이 - 5)
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        run++;
      } else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        run++;
      } else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }

  // 규칙 2: 2x2 같은 색 블록마다 3점
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) score += 3;
    }
  }

  // 규칙 3: 1:1:3:1:1 패턴(양옆 4칸 밝음)마다 40점
  const patternA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const patternB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  function matches(get, i, pattern) {
    for (let k = 0; k < pattern.length; k++) {
      if (get(i + k) !== pattern[k]) return false;
    }
    return true;
  }
  for (let r = 0; r < size; r++) {
    const row = modules[r];
    for (let c = 0; c + 11 <= size; c++) {
      if (matches((i) => row[i], c, patternA)) score += 40;
      if (matches((i) => row[i], c, patternB)) score += 40;
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r + 11 <= size; r++) {
      if (matches((i) => modules[i][c], r, patternA)) score += 40;
      if (matches((i) => modules[i][c], r, patternB)) score += 40;
    }
  }

  // 규칙 4: 어두운 모듈 비율이 50%에서 5% 벗어날 때마다 10점
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) if (modules[r][c]) dark++;
  }
  const percent = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(percent - 50) / 5) * 10;

  return score;
}

/* ---- QR 생성 ---- */
/**
 * @param {string} text 담을 내용(UTF-8 바이트 모드)
 * @param {string} ecLevel 'L' | 'M' | 'Q' | 'H'
 * @param {number|null} forcedMask 테스트용 마스크 고정(0~7)
 * @returns {{version:number,size:number,modules:number[][],mask:number,ecLevel:string,byteLength:number}}
 */
function qrEncode(text, ecLevel, forcedMask) {
  const level = QR_EC_LEVELS.indexOf(ecLevel) >= 0 ? ecLevel : 'M';
  const levelIndex = QR_EC_LEVELS.indexOf(level);
  const bytes = utf8Encode(text == null ? '' : String(text));

  const version = pickVersion(bytes.length, levelIndex);
  if (version < 0) {
    throw new Error('내용이 너무 깁니다. 오류 복원 수준을 낮추거나 내용을 줄여 주세요.');
  }

  /* --- 데이터 코드워드 만들기 --- */
  const totalDataCodewords = dataCodewordCount(version, levelIndex);
  const capacityBits = totalDataCodewords * 8;
  const bitBuffer = [];

  function pushBits(value, length) {
    for (let i = length - 1; i >= 0; i--) bitBuffer.push((value >> i) & 1);
  }

  pushBits(0x4, 4); // 바이트 모드
  pushBits(bytes.length, version < 10 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

  const terminator = Math.min(4, capacityBits - bitBuffer.length);
  for (let i = 0; i < terminator; i++) bitBuffer.push(0);

  while (bitBuffer.length % 8 !== 0) bitBuffer.push(0);

  const codewords = [];
  for (let i = 0; i < bitBuffer.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bitBuffer[i + j];
    codewords.push(byte);
  }

  const padBytes = [0xEC, 0x11];
  let padIndex = 0;
  while (codewords.length < totalDataCodewords) {
    codewords.push(padBytes[padIndex % 2]);
    padIndex++;
  }

  /* --- 블록 분할 + 오류 정정 코드 --- */
  const spec = QR_RS_TABLE[version - 1][levelIndex];
  const dataBlocks = [];
  const eccBlocks = [];
  let offset = 0;

  for (let s = 0; s < spec.length; s++) {
    const numBlocks = spec[s][0];
    const totalCount = spec[s][1];
    const dataCount = spec[s][2];
    const eccCount = totalCount - dataCount;
    for (let b = 0; b < numBlocks; b++) {
      const block = codewords.slice(offset, offset + dataCount);
      offset += dataCount;
      dataBlocks.push(block);
      eccBlocks.push(rsEncode(block, eccCount));
    }
  }

  /* --- 인터리브 --- */
  const finalCodewords = [];
  let maxData = 0;
  for (let i = 0; i < dataBlocks.length; i++) maxData = Math.max(maxData, dataBlocks[i].length);
  for (let i = 0; i < maxData; i++) {
    for (let b = 0; b < dataBlocks.length; b++) {
      if (i < dataBlocks[b].length) finalCodewords.push(dataBlocks[b][i]);
    }
  }
  let maxEcc = 0;
  for (let i = 0; i < eccBlocks.length; i++) maxEcc = Math.max(maxEcc, eccBlocks[i].length);
  for (let i = 0; i < maxEcc; i++) {
    for (let b = 0; b < eccBlocks.length; b++) {
      if (i < eccBlocks[b].length) finalCodewords.push(eccBlocks[b][i]);
    }
  }

  /* --- 비트로 변환 (남는 비트는 0) --- */
  const allBits = [];
  for (let i = 0; i < finalCodewords.length; i++) {
    for (let j = 7; j >= 0; j--) allBits.push((finalCodewords[i] >> j) & 1);
  }

  /* --- 행렬 구성 --- */
  const m = createMatrix(version);
  placeFinder(m, 0, 0);
  placeFinder(m, m.size - 7, 0);
  placeFinder(m, 0, m.size - 7);
  placeTiming(m);
  placeAlignment(m, version);
  placeFormatInfo(m, level, 0); // 자리 확보용(마스크 확정 후 다시 씀)
  placeVersionInfo(m, version);
  placeDataBits(m, allBits);

  /* --- 마스크 선택 --- */
  let bestMask = 0;
  let bestModules = null;
  let bestScore = Infinity;
  const candidates = forcedMask == null ? [0, 1, 2, 3, 4, 5, 6, 7] : [forcedMask];

  for (let i = 0; i < candidates.length; i++) {
    const mask = candidates[i];
    const fresh = createMatrix(version);
    fresh.modules = m.modules.map((row) => Uint8Array.from(row));
    fresh.reserved = m.reserved.map((row) => Uint8Array.from(row));
    placeFormatInfo(fresh, level, mask);
    const masked = applyMask(fresh, mask);
    const score = penaltyScore(masked);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestModules = masked;
    }
  }

  return {
    version: version,
    size: m.size,
    modules: bestModules,
    mask: bestMask,
    ecLevel: level,
    byteLength: bytes.length
  };
}

/* ============================================================
   2. 담을 문자열 만들기 (Wi-Fi · URL · 연락처)
   ============================================================ */

/** Wi-Fi QR 규격: \, ;, ,, : 는 역슬래시로 이스케이프한다. */
function escapeWifiValue(value) {
  return String(value == null ? '' : value).replace(/([\\;,:"])/g, '\\$1');
}

/**
 * WIFI:T:WPA;S:SSID;P:비밀번호;H:true;;
 * @param {{ssid:string,encryption:string,password:string,hidden:boolean}} data
 */
function wifiPayload(data) {
  const encryption = data.encryption === 'WEP' || data.encryption === 'nopass' ? data.encryption : 'WPA';
  let out = 'WIFI:';
  out += 'T:' + encryption + ';';
  out += 'S:' + escapeWifiValue(data.ssid) + ';';
  if (encryption !== 'nopass' && data.password) {
    out += 'P:' + escapeWifiValue(data.password) + ';';
  }
  if (data.hidden) out += 'H:true;';
  out += ';';
  return out;
}

/** 스킴이 없으면 https:// 를 붙인다. */
function normalizeUrl(raw) {
  const value = String(raw == null ? '' : raw).trim();
  if (!value) return '';
  /* 스킴은 '://'가 붙은 형태이거나, QR에 그대로 담기는 알려진 스킴만 인정한다.
     'example.com:8080'·'192.168.0.1:8080'처럼 호스트:포트를 스킴으로 오인하지 않도록. */
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(value)) return value;
  if (/^(https?|ftp|mailto|tel|sms|geo|bitcoin|magnet):/i.test(value)) return value;
  if (value.indexOf('//') === 0) return 'https:' + value;
  return 'https://' + value;
}

function escapeVcardValue(value) {
  return String(value == null ? '' : value).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
}

/**
 * 연락처 QR
 * @param {{type:string,name:string,phone:string,email:string,org:string,message:string}} data
 */
function contactPayload(data) {
  const type = data.type || 'vcard';
  const phone = String(data.phone || '').trim();
  const email = String(data.email || '').trim();

  if (type === 'tel') {
    return phone ? 'tel:' + phone.replace(/[^\d+*#]/g, '') : '';
  }
  if (type === 'mailto') {
    if (!email) return '';
    const subject = String(data.message || '').trim();
    return 'mailto:' + email + (subject ? '?subject=' + encodeURIComponent(subject) : '');
  }
  if (type === 'sms') {
    if (!phone) return '';
    const body = String(data.message || '').trim();
    return 'SMSTO:' + phone.replace(/[^\d+]/g, '') + ':' + body;
  }

  const name = String(data.name || '').trim();
  const org = String(data.org || '').trim();
  if (!name && !phone && !email && !org) return '';
  const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
  lines.push('N:' + escapeVcardValue(name) + ';;;;');
  lines.push('FN:' + escapeVcardValue(name || org || phone || email));
  if (org) lines.push('ORG:' + escapeVcardValue(org));
  if (phone) lines.push('TEL;TYPE=CELL:' + phone.replace(/[^\d+*#]/g, ''));
  if (email) lines.push('EMAIL:' + email);
  lines.push('END:VCARD');
  return lines.join('\n');
}

/* ============================================================
   3. 색·이미지 도우미
   ============================================================ */

const QR_MAX_SIZE = 1400;

/** #rrggbb 형식만 허용 */
function normalizeHexColor(value, fallback) {
  const v = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    return ('#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]).toLowerCase();
  }
  return fallback;
}

function hexToRgb(hex) {
  const h = normalizeHexColor(hex, '#000000');
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16)
  };
}

function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  const channel = function (value) {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

function clampSize(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 512;
  return Math.max(64, Math.min(QR_MAX_SIZE, n));
}

function clampMargin(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 4;
  return Math.max(0, Math.min(16, n));
}

/** QR 그림(SVG 문자열) 만들기 */
function qrToSvg(qr, options) {
  const opts = options || {};
  const size = clampSize(opts.size);
  const margin = clampMargin(opts.margin);
  const fg = normalizeHexColor(opts.fg, '#000000');
  const bg = normalizeHexColor(opts.bg, '#ffffff');
  const dim = qr.size + margin * 2;

  let path = '';
  for (let r = 0; r < qr.size; r++) {
    let runStart = -1;
    for (let c = 0; c <= qr.size; c++) {
      const dark = c < qr.size && qr.modules[r][c] === 1;
      if (dark && runStart < 0) runStart = c;
      if (!dark && runStart >= 0) {
        path += 'M' + (runStart + margin) + ' ' + (r + margin) + 'h' + (c - runStart) + 'v1h-' + (c - runStart) + 'z';
        runStart = -1;
      }
    }
  }

  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
    '" viewBox="0 0 ' + dim + ' ' + dim + '" shape-rendering="crispEdges" role="img" aria-label="QR 코드">' +
    '<rect width="' + dim + '" height="' + dim + '" fill="' + bg + '"/>' +
    '<path d="' + path + '" fill="' + fg + '"/>' +
    '</svg>';
}

/** QR 그림(캔버스) 그리기 */
function drawQrToCanvas(canvas, qr, options) {
  const opts = options || {};
  const margin = clampMargin(opts.margin);
  const dim = qr.size + margin * 2;
  const target = clampSize(opts.size);
  const scale = Math.max(1, Math.floor(target / dim));
  const pixels = dim * scale;

  canvas.width = pixels;
  canvas.height = pixels;

  const ctx = canvas.getContext('2d');
  const fg = normalizeHexColor(opts.fg, '#000000');
  const bg = normalizeHexColor(opts.bg, '#ffffff');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, pixels, pixels);
  ctx.fillStyle = fg;
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r][c] !== 1) continue;
      ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
    }
  }
  return pixels;
}

/* ============================================================
   4. 화면 (DOM이 있을 때만 실행)
   ============================================================ */

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', init);
}

function init() {
  const $ = (id) => document.getElementById(id);

  const THEME_KEY = 'qr-maker.theme';
  const el = {
    tabs: Array.prototype.slice.call(document.querySelectorAll('[data-tab]')),
    panels: {
      wifi: $('panelWifi'),
      url: $('panelUrl'),
      text: $('panelText'),
      contact: $('panelContact')
    },
    ssid: $('wifiSsid'),
    encryption: $('wifiEncryption'),
    password: $('wifiPassword'),
    togglePassword: $('togglePassword'),
    hidden: $('wifiHidden'),
    urlInput: $('urlInput'),
    autoHttps: $('autoHttps'),
    urlNormalized: $('urlNormalized'),
    textInput: $('textInput'),
    contactType: $('contactType'),
    contactName: $('contactName'),
    contactPhone: $('contactPhone'),
    contactEmail: $('contactEmail'),
    contactOrg: $('contactOrg'),
    contactMessage: $('contactMessage'),
    contactNameWrap: $('contactNameWrap'),
    contactPhoneWrap: $('contactPhoneWrap'),
    contactEmailWrap: $('contactEmailWrap'),
    contactOrgWrap: $('contactOrgWrap'),
    contactMessageWrap: $('contactMessageWrap'),
    contactMessageLabel: $('contactMessageLabel'),
    qrCanvas: $('qrCanvas'),
    qrEmpty: $('qrEmpty'),
    metaVersion: $('metaVersion'),
    metaModules: $('metaModules'),
    metaEc: $('metaEc'),
    metaBytes: $('metaBytes'),
    payloadText: $('payloadText'),
    togglePayload: $('togglePayload'),
    warningBox: $('warningBox'),
    sizeInput: $('sizeInput'),
    sizeOutput: $('sizeOutput'),
    marginInput: $('marginInput'),
    marginOutput: $('marginOutput'),
    ecSelect: $('ecSelect'),
    fgColor: $('fgColor'),
    bgColor: $('bgColor'),
    resetColors: $('resetColors'),
    contrastNote: $('contrastNote'),
    downloadSvg: $('downloadSvg'),
    downloadPng: $('downloadPng'),
    printCard: $('printCard'),
    printSsid: $('printSsid'),
    printPassword: $('printPassword'),
    printPasswordRow: $('printPasswordRow'),
    printQr: $('printQr'),
    printTitle: $('printTitle'),
    printHint: $('printHint'),
    themeToggle: $('themeToggle'),
    toast: $('toast'),
    year: $('year')
  };

  const state = {
    tab: 'wifi',
    payload: '',
    qr: null,
    showPayload: false
  };

  if (el.year) el.year.textContent = String(new Date().getFullYear());
  if (el.sizeOutput) el.sizeOutput.textContent = el.sizeInput.value + 'px';
  if (el.marginOutput) el.marginOutput.textContent = el.marginInput.value + '칸';

  /* ---------- 테마 ---------- */
  function applyTheme(theme) {
    if (theme === 'dark' || theme === 'light') {
      document.documentElement.setAttribute('data-theme', theme);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }
  let storedTheme = null;
  try { storedTheme = localStorage.getItem(THEME_KEY); } catch (e) {}
  applyTheme(storedTheme);

  if (el.themeToggle) {
    el.themeToggle.addEventListener('click', function () {
      const current = document.documentElement.getAttribute('data-theme');
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const next = current ? (current === 'dark' ? 'light' : 'dark') : (prefersDark ? 'light' : 'dark');
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  let toastTimer = 0;
  function showToast(message, isError) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.hidden = false;
    el.toast.className = 'toast' + (isError ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.toast.hidden = true; }, 2800);
  }

  /* ---------- 탭 ---------- */
  function selectTab(tab) {
    state.tab = tab;
    el.tabs.forEach(function (button) {
      const active = button.getAttribute('data-tab') === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.tabIndex = active ? 0 : -1;
    });
    Object.keys(el.panels).forEach(function (key) {
      const panel = el.panels[key];
      if (!panel) return;
      panel.hidden = key !== tab;
    });
    render();
  }

  el.tabs.forEach(function (button, index) {
    button.addEventListener('click', function () {
      selectTab(button.getAttribute('data-tab'));
    });
    button.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const next = (index + (event.key === 'ArrowRight' ? 1 : el.tabs.length - 1)) % el.tabs.length;
      el.tabs[next].focus();
      selectTab(el.tabs[next].getAttribute('data-tab'));
    });
  });

  /* ---------- 비밀번호 보기 ---------- */
  if (el.togglePassword) {
    el.togglePassword.addEventListener('click', function () {
      const showing = el.password.type === 'text';
      el.password.type = showing ? 'password' : 'text';
      el.togglePassword.textContent = showing ? '보기' : '숨기기';
      el.togglePassword.setAttribute('aria-pressed', showing ? 'false' : 'true');
    });
  }

  /* ---------- 암호화 방식에 따라 비밀번호 칸 숨김 ---------- */
  function syncPasswordField() {
    const noPass = el.encryption.value === 'nopass';
    el.password.disabled = noPass;
    el.togglePassword.disabled = noPass;
    el.password.placeholder = noPass ? '암호 없는 네트워크' : 'Wi-Fi 비밀번호';
  }

  /* ---------- 연락처 종류에 따라 칸 숨김 ---------- */
  function syncContactFields() {
    const type = el.contactType.value;
    el.contactNameWrap.hidden = type !== 'vcard';
    el.contactOrgWrap.hidden = type !== 'vcard';
    el.contactPhoneWrap.hidden = type === 'mailto';
    el.contactEmailWrap.hidden = type === 'tel' || type === 'sms';
    el.contactMessageWrap.hidden = type === 'vcard';
    el.contactMessageLabel.textContent = type === 'mailto' ? '메일 제목 (선택)' : '문자 내용 (선택)';
    if (type === 'tel') {
      el.contactPhone.placeholder = '010-1234-5678';
    } else {
      el.contactPhone.placeholder = '02-123-4567';
    }
  }

  /* ---------- 담을 문자열 계산 ---------- */
  function currentPayload() {
    if (state.tab === 'wifi') {
      const ssid = el.ssid.value.trim();
      if (!ssid) return '';
      return wifiPayload({
        ssid: ssid,
        encryption: el.encryption.value,
        password: el.password.value,
        hidden: el.hidden.checked
      });
    }
    if (state.tab === 'url') {
      const raw = el.urlInput.value.trim();
      if (!raw) return '';
      return el.autoHttps.checked ? normalizeUrl(raw) : raw;
    }
    if (state.tab === 'text') {
      return el.textInput.value;
    }
    return contactPayload({
      type: el.contactType.value,
      name: el.contactName.value,
      phone: el.contactPhone.value,
      email: el.contactEmail.value,
      org: el.contactOrg.value,
      message: el.contactMessage.value
    });
  }

  /* ---------- 미리보기 ---------- */
  let renderFrame = 0;
  function scheduleRender() {
    if (renderFrame) return;
    renderFrame = window.requestAnimationFrame(function () {
      renderFrame = 0;
      render();
    });
  }

  function maskPayload(text) {
    if (!state.showPayload && state.tab === 'wifi' && el.password.value && el.encryption.value !== 'nopass') {
      return text.replace(/(P:)((?:\\.|[^;\\])*)/, function (all, prefix, value) {
        return prefix + '•'.repeat(value.length);
      });
    }
    return text;
  }

  function render() {
    const payload = currentPayload();
    state.payload = payload;

    let qr = null;
    let error = '';
    if (payload) {
      try {
        qr = qrEncode(payload, el.ecSelect.value, null);
      } catch (err) {
        qr = null;
        error = err && err.message ? err.message : 'QR 코드를 만들지 못했습니다.';
      }
    }
    state.qr = qr;

    const hasQr = Boolean(qr);
    if (el.qrEmpty) el.qrEmpty.hidden = hasQr;
    if (el.qrCanvas) el.qrCanvas.hidden = !hasQr;

    if (hasQr && el.qrCanvas) {
      drawQrToCanvas(el.qrCanvas, qr, {
        size: parseInt(el.sizeInput.value, 10),
        margin: parseInt(el.marginInput.value, 10),
        fg: el.fgColor.value,
        bg: el.bgColor.value
      });
    }

    el.metaVersion.textContent = hasQr ? '버전 ' + qr.version : '-';
    el.metaModules.textContent = hasQr ? qr.size + ' × ' + qr.size : '-';
    el.metaEc.textContent = hasQr ? qr.ecLevel : '-';
    el.metaBytes.textContent = hasQr ? qr.byteLength + 'B' : '-';

    el.downloadSvg.disabled = !hasQr;
    el.downloadPng.disabled = !hasQr;
    if (el.printCard) el.printCard.disabled = !hasQr;

    if (el.payloadText) {
      el.payloadText.textContent = payload ? maskPayload(payload) : '아직 입력한 내용이 없습니다.';
    }
    if (el.urlNormalized) {
      const raw = el.urlInput.value.trim();
      el.urlNormalized.textContent = raw && el.autoHttps.checked
        ? 'QR에 담길 주소: ' + normalizeUrl(raw)
        : 'QR에 담길 주소: ' + (raw || '-');
    }

    updateWarning(payload, qr, error);
    updateContrast();
  }

  function updateWarning(payload, qr, error) {
    const messages = [];
    if (error) messages.push(error);
    if (state.tab === 'wifi' && !el.ssid.value.trim()) {
      messages.push('네트워크 이름(SSID)을 입력하면 Wi-Fi QR이 만들어집니다.');
    }
    if (qr && state.tab === 'wifi' && el.encryption.value !== 'nopass' && !el.password.value) {
      messages.push('비밀번호가 비어 있습니다. 암호 없는 네트워크라면 암호화 방식을 "암호 없음"으로 바꿔 주세요.');
    }
    if (qr && qr.version >= 20) {
      messages.push('내용이 길어 QR이 촘촘합니다(버전 ' + qr.version + '). 인쇄 크기를 키우거나 내용을 줄이면 인식이 쉬워집니다.');
    }
    if (payload && !qr && !error) {
      messages.push('QR을 만들 수 없습니다. 내용을 확인해 주세요.');
    }

    if (!el.warningBox) return;
    if (!messages.length) {
      el.warningBox.hidden = true;
      el.warningBox.textContent = '';
      return;
    }
    el.warningBox.hidden = false;
    el.warningBox.textContent = messages.join(' ');
  }

  function updateContrast() {
    if (!el.contrastNote) return;
    const fg = normalizeHexColor(el.fgColor.value, '#000000');
    const bg = normalizeHexColor(el.bgColor.value, '#ffffff');
    const ratio = contrastRatio(fg, bg);
    const fgLight = relativeLuminance(fg) > relativeLuminance(bg);
    let text = '대비 ' + ratio.toFixed(1) + ':1';
    let level = 'ok';

    if (ratio < 3) {
      text += ' · 대비가 너무 낮아 스캔이 안 될 수 있습니다';
      level = 'err';
    } else if (ratio < 7) {
      text += ' · 스캔은 되지만 인쇄하면 흐려질 수 있습니다';
      level = 'warn';
    } else {
      text += ' · 스캔하기 좋은 대비입니다';
    }
    if (fgLight) {
      text += ' · 밝은 색 위에 어두운 배경(반전)은 일부 앱에서 인식되지 않습니다';
      if (level === 'ok') level = 'warn';
    }
    el.contrastNote.textContent = text;
    el.contrastNote.className = 'contrast-note ' + level;
  }

  /* ---------- 저장 ---------- */
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function fileBaseName() {
    const now = new Date();
    const stamp = now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
    const kind = state.tab === 'wifi' ? 'wifi' : state.tab === 'url' ? 'url' : state.tab === 'text' ? 'text' : 'contact';
    return 'qr-' + kind + '-' + stamp;
  }

  function svgMarkup() {
    return qrToSvg(state.qr, {
      size: parseInt(el.sizeInput.value, 10),
      margin: parseInt(el.marginInput.value, 10),
      fg: el.fgColor.value,
      bg: el.bgColor.value
    });
  }

  if (el.downloadSvg) {
    el.downloadSvg.addEventListener('click', function () {
      if (!state.qr) return;
      const blob = new Blob([svgMarkup()], { type: 'image/svg+xml;charset=utf-8' });
      downloadBlob(blob, fileBaseName() + '.svg');
      showToast('SVG 파일로 저장했습니다.');
    });
  }

  if (el.downloadPng) {
    el.downloadPng.addEventListener('click', function () {
      if (!state.qr) return;
      const canvas = document.createElement('canvas');
      drawQrToCanvas(canvas, state.qr, {
        size: parseInt(el.sizeInput.value, 10),
        margin: parseInt(el.marginInput.value, 10),
        fg: el.fgColor.value,
        bg: el.bgColor.value
      });
      canvas.toBlob(function (blob) {
        if (!blob) {
          showToast('PNG 저장에 실패했습니다. SVG 저장을 이용해 주세요.', true);
          return;
        }
        downloadBlob(blob, fileBaseName() + '.png');
        showToast('PNG 파일로 저장했습니다.');
      }, 'image/png');
    });
  }

  /* ---------- 인쇄용 카드 ---------- */
  function fillPrintCard() {
    const svg = svgMarkup();
    el.printQr.innerHTML = svg;
    if (state.tab === 'wifi') {
      el.printTitle.textContent = 'Wi-Fi 접속 안내';
      el.printSsid.textContent = el.ssid.value.trim() || '-';
      if (el.password.value && el.encryption.value !== 'nopass') {
        el.printPasswordRow.hidden = false;
        el.printPassword.textContent = el.password.value;
      } else {
        el.printPasswordRow.hidden = el.encryption.value === 'nopass';
        el.printPassword.textContent = '없음';
      }
      el.printHint.textContent = '휴대폰 카메라로 아래 QR을 비추면 Wi-Fi에 자동으로 연결됩니다.';
    } else if (state.tab === 'url') {
      el.printTitle.textContent = 'QR 코드 안내';
      el.printSsid.textContent = normalizeUrl(el.urlInput.value);
      el.printPasswordRow.hidden = true;
      el.printHint.textContent = '휴대폰 카메라로 QR을 비추면 해당 주소가 열립니다.';
    } else if (state.tab === 'contact') {
      el.printTitle.textContent = '연락처 QR';
      el.printSsid.textContent = el.contactName.value.trim() || el.contactPhone.value.trim() || el.contactEmail.value.trim() || '-';
      el.printPasswordRow.hidden = true;
      el.printHint.textContent = '휴대폰 카메라로 QR을 비추면 연락처가 열립니다.';
    } else {
      el.printTitle.textContent = 'QR 코드 안내';
      el.printSsid.textContent = el.textInput.value.slice(0, 60) || '-';
      el.printPasswordRow.hidden = true;
      el.printHint.textContent = '휴대폰 카메라로 QR을 비춰 확인하세요.';
    }
  }

  if (el.printCard) {
    el.printCard.addEventListener('click', function () {
      if (!state.qr) return;
      fillPrintCard();
      window.print();
    });
  }

  /* ---------- 입력 이벤트 ---------- */
  const inputs = [
    el.ssid, el.encryption, el.password, el.hidden,
    el.urlInput, el.autoHttps, el.textInput,
    el.contactType, el.contactName, el.contactPhone, el.contactEmail, el.contactOrg, el.contactMessage,
    el.ecSelect, el.fgColor, el.bgColor
  ];
  inputs.forEach(function (input) {
    if (!input) return;
    input.addEventListener('input', function () {
      scheduleRender();
    });
    input.addEventListener('change', function () {
      scheduleRender();
    });
  });

  if (el.encryption) {
    el.encryption.addEventListener('change', syncPasswordField);
  }
  if (el.contactType) {
    el.contactType.addEventListener('change', syncContactFields);
  }

  if (el.sizeInput) {
    el.sizeInput.addEventListener('input', function () {
      el.sizeOutput.textContent = el.sizeInput.value + 'px';
      scheduleRender();
    });
  }
  if (el.marginInput) {
    el.marginInput.addEventListener('input', function () {
      el.marginOutput.textContent = el.marginInput.value + '칸';
      scheduleRender();
    });
  }

  if (el.resetColors) {
    el.resetColors.addEventListener('click', function () {
      el.fgColor.value = '#000000';
      el.bgColor.value = '#ffffff';
      scheduleRender();
      showToast('기본 색상으로 되돌렸습니다.');
    });
  }

  if (el.togglePayload) {
    el.togglePayload.addEventListener('click', function () {
      state.showPayload = !state.showPayload;
      el.togglePayload.textContent = state.showPayload ? '내용 가리기' : '내용 보기';
      el.togglePayload.setAttribute('aria-pressed', state.showPayload ? 'true' : 'false');
      render();
    });
  }

  /* ---------- 시작 ---------- */
  syncPasswordField();
  syncContactFields();
  el.downloadSvg.disabled = true;
  el.downloadPng.disabled = true;
  render();

  // 첫 화면에서 바로 QR이 보이도록 예시 값을 채우지 않고, SSID 칸에 포커스만 둔다.
  if (el.ssid) el.ssid.focus({ preventScroll: true });
}

/* Node·테스트 환경에서 계산 함수를 쓸 수 있게 내보냅니다. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    utf8Encode,
    qrEncode,
    pickVersion,
    byteCapacity,
    dataCodewordCount,
    wifiPayload,
    normalizeUrl,
    contactPayload,
    escapeWifiValue,
    qrToSvg,
    contrastRatio,
    QR_EC_LEVELS
  };
}
