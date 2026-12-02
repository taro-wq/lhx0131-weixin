/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/utils/captcha.js
 * 说明：图形验证码（服务端生成 SVG，5 分钟有效，一次性使用）
 */
const crypto = require('crypto');

const LHX_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LHX_TTL = 5 * 60 * 1000;
const lhxStore = new Map();

function lhxRandom(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** 清理过期验证码，避免内存泄漏 */
function lhxCleanExpired() {
  const lhxNow = Date.now();
  for (const [key, value] of lhxStore) {
    if (value.expire < lhxNow) lhxStore.delete(key);
  }
}

/** 生成验证码：返回 { id, svg } */
function lhxCreateCaptcha() {
  lhxCleanExpired();

  let lhxCode = '';
  for (let i = 0; i < 4; i += 1) {
    lhxCode += LHX_CHARS[lhxRandom(0, LHX_CHARS.length - 1)];
  }
  const lhxId = crypto.randomUUID();
  lhxStore.set(lhxId, { code: lhxCode, expire: Date.now() + LHX_TTL });

  const lhxWidth = 132;
  const lhxHeight = 44;
  let lhxText = '';
  for (let i = 0; i < lhxCode.length; i += 1) {
    const lhxX = 16 + i * 28;
    const lhxY = 30 + lhxRandom(-3, 3);
    const lhxRotate = lhxRandom(-18, 18);
    const lhxColor = ['#07c160', '#0f9d58', '#1a1a1a', '#2f7a5b'][lhxRandom(0, 3)];
    lhxText += `<text x="${lhxX}" y="${lhxY}" transform="rotate(${lhxRotate} ${lhxX} ${lhxY})" font-size="${lhxRandom(22, 26)}" font-family="Arial,Helvetica,sans-serif" font-weight="700" fill="${lhxColor}">${lhxCode[i]}</text>`;
  }

  let lhxNoise = '';
  for (let i = 0; i < 5; i += 1) {
    lhxNoise += `<line x1="${lhxRandom(0, lhxWidth)}" y1="${lhxRandom(0, lhxHeight)}" x2="${lhxRandom(0, lhxWidth)}" y2="${lhxRandom(0, lhxHeight)}" stroke="#b9d9c9" stroke-width="1" />`;
  }
  for (let i = 0; i < 24; i += 1) {
    lhxNoise += `<circle cx="${lhxRandom(0, lhxWidth)}" cy="${lhxRandom(0, lhxHeight)}" r="1" fill="#cfe6da" />`;
  }

  const lhxSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lhxWidth}" height="${lhxHeight}" viewBox="0 0 ${lhxWidth} ${lhxHeight}" role="img" aria-label="图形验证码">
  <rect width="100%" height="100%" fill="#f3faf6" rx="6"/>
  ${lhxNoise}
  ${lhxText}
</svg>`;

  return { id: lhxId, svg: lhxSvg };
}

/** 校验验证码：一次性，校验后立即失效 */
function lhxVerifyCaptcha(id, code) {
  if (!id || !code) return false;
  const lhxRecord = lhxStore.get(id);
  if (!lhxRecord) return false;
  lhxStore.delete(id);
  if (lhxRecord.expire < Date.now()) return false;
  return lhxRecord.code.toLowerCase() === String(code).trim().toLowerCase();
}

module.exports = { lhxCreateCaptcha, lhxVerifyCaptcha };
