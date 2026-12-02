/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/utils/auth.js
 * 说明：密码加盐哈希（scrypt）、Token 签发与校验、登录 / 管理员鉴权中间件
 */
const crypto = require('crypto');
const { lhxDb } = require('../db');
const { lhxFail } = require('./response');

const LHX_TOKEN_SECRET = process.env.LHX_TOKEN_SECRET || 'lhx-weixin-dev-secret-2026';
const LHX_TOKEN_TTL = 7 * 24 * 60 * 60 * 1000; // 7 天

/** 密码加密存储：salt:hash（scrypt） */
function lhxHashPassword(password) {
  const lhxSalt = crypto.randomBytes(16).toString('hex');
  const lhxHash = crypto.scryptSync(password, lhxSalt, 64).toString('hex');
  return `${lhxSalt}:${lhxHash}`;
}

/** 校验密码，使用时间恒定比较防止时序攻击 */
function lhxVerifyPassword(password, stored) {
  if (typeof stored !== 'string' || !stored.includes(':')) return false;
  const [lhxSalt, lhxHash] = stored.split(':');
  const lhxActual = crypto.scryptSync(password, lhxSalt, 64);
  const lhxExpected = Buffer.from(lhxHash, 'hex');
  if (lhxActual.length !== lhxExpected.length) return false;
  return crypto.timingSafeEqual(lhxActual, lhxExpected);
}

function lhxBase64Url(input) {
  return Buffer.from(input).toString('base64url');
}

/** 签发 token：payload.signature */
function lhxCreateToken(user) {
  const lhxPayload = lhxBase64Url(JSON.stringify({
    id: user.id,
    role: user.role,
    exp: Date.now() + LHX_TOKEN_TTL,
  }));
  const lhxSign = crypto.createHmac('sha256', LHX_TOKEN_SECRET).update(lhxPayload).digest('base64url');
  return `${lhxPayload}.${lhxSign}`;
}

/** 校验 token，返回 payload 或 null */
function lhxParseToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [lhxPayload, lhxSign] = token.split('.');
  const lhxExpect = crypto.createHmac('sha256', LHX_TOKEN_SECRET).update(lhxPayload).digest('base64url');
  if (lhxSign !== lhxExpect) return null;
  try {
    const lhxData = JSON.parse(Buffer.from(lhxPayload, 'base64url').toString('utf8'));
    if (!lhxData.exp || lhxData.exp < Date.now()) return null;
    return lhxData;
  } catch {
    return null;
  }
}

/** 从请求头读取 token */
function lhxReadToken(req) {
  const lhxHeader = req.headers.authorization || '';
  return lhxHeader.startsWith('Bearer ') ? lhxHeader.slice(7) : '';
}

/** 输出安全的用户信息（不含密码） */
function lhxSafeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    email: row.email,
    avatar: row.avatar,
    role: row.role,
    createdAt: row.created_at,
  };
}

/** 登录校验中间件 */
function lhxAuthRequired(req, res, next) {
  const lhxData = lhxParseToken(lhxReadToken(req));
  if (!lhxData) return lhxFail(res, 401, '登录已失效，请重新登录');
  const lhxUser = lhxDb.prepare('SELECT * FROM lhx_users WHERE id = ? AND status = 1').get(lhxData.id);
  if (!lhxUser) return lhxFail(res, 401, '账号不存在或已被禁用');
  req.lhxUser = lhxUser;
  return next();
}

/** 管理员校验中间件（未登录 401，非管理员 403） */
function lhxAdminRequired(req, res, next) {
  lhxAuthRequired(req, res, () => {
    if (req.lhxUser.role !== 'admin') return lhxFail(res, 403, '无管理员权限');
    return next();
  });
}

module.exports = {
  lhxHashPassword,
  lhxVerifyPassword,
  lhxCreateToken,
  lhxParseToken,
  lhxReadToken,
  lhxSafeUser,
  lhxAuthRequired,
  lhxAdminRequired,
};
