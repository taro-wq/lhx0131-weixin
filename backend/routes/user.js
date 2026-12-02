/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/routes/user.js
 * 说明：用户模块接口（注册、登录、个人资料、收藏、我的评论）
 */
const express = require('express');
const { lhxDb, lhxCount } = require('../db');
const { lhxOk, lhxFail, lhxInt, lhxStr } = require('../utils/response');
const { lhxAuthRequired, lhxHashPassword, lhxVerifyPassword, lhxCreateToken, lhxSafeUser } = require('../utils/auth');
const { lhxVerifyCaptcha } = require('../utils/captcha');

const router = express.Router();

const LHX_USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_]{2,15}$/;
const LHX_PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d)\S{6,20}$/;
const LHX_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function lhxNowText() {
  const lhxDate = new Date();
  const lhxPad = (num) => String(num).padStart(2, '0');
  return `${lhxDate.getFullYear()}-${lhxPad(lhxDate.getMonth() + 1)}-${lhxPad(lhxDate.getDate())} ${lhxPad(lhxDate.getHours())}:${lhxPad(lhxDate.getMinutes())}:${lhxPad(lhxDate.getSeconds())}`;
}

// 注册
router.post('/register', (req, res) => {
  const lhxUsername = lhxStr(req.body.username, 16);
  const lhxPassword = typeof req.body.password === 'string' ? req.body.password : '';
  const lhxNickname = lhxStr(req.body.nickname, 16) || lhxUsername;
  const lhxEmail = lhxStr(req.body.email, 60);
  const lhxCaptchaId = lhxStr(req.body.captchaId, 64);
  const lhxCaptchaCode = lhxStr(req.body.captchaCode, 8);

  if (!LHX_USERNAME_RE.test(lhxUsername)) return lhxFail(res, 400, '用户名需以字母开头，3-16 位字母、数字或下划线');
  if (!LHX_PASSWORD_RE.test(lhxPassword)) return lhxFail(res, 400, '密码需 6-20 位，且同时包含字母和数字');
  if (lhxEmail && !LHX_EMAIL_RE.test(lhxEmail)) return lhxFail(res, 400, '邮箱格式不正确');
  if (!lhxVerifyCaptcha(lhxCaptchaId, lhxCaptchaCode)) return lhxFail(res, 400, '图形验证码错误或已失效');

  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_users WHERE username = ?').get(lhxUsername);
  if (lhxExists) return lhxFail(res, 409, '该用户名已被注册');

  const lhxResult = lhxDb.prepare(`
    INSERT INTO lhx_users (username, password, nickname, email, avatar, role, status, created_at)
    VALUES (?, ?, ?, ?, ?, 'user', 1, ?)
  `).run(lhxUsername, lhxHashPassword(lhxPassword), lhxNickname, lhxEmail, 'images/avatars/avatar-2.svg', lhxNowText());

  const lhxUser = lhxDb.prepare('SELECT * FROM lhx_users WHERE id = ?').get(Number(lhxResult.lastInsertRowid));
  return lhxOk(res, { token: lhxCreateToken(lhxUser), user: lhxSafeUser(lhxUser) }, '注册成功');
});

// 登录（校验密码 + 图形验证码，返回 token 用于登录态保持）
router.post('/login', (req, res) => {
  const lhxUsername = lhxStr(req.body.username, 16);
  const lhxPassword = typeof req.body.password === 'string' ? req.body.password : '';
  const lhxCaptchaId = lhxStr(req.body.captchaId, 64);
  const lhxCaptchaCode = lhxStr(req.body.captchaCode, 8);

  if (!lhxUsername || !lhxPassword) return lhxFail(res, 400, '请输入用户名和密码');
  if (!lhxVerifyCaptcha(lhxCaptchaId, lhxCaptchaCode)) return lhxFail(res, 400, '图形验证码错误或已失效');

  const lhxUser = lhxDb.prepare('SELECT * FROM lhx_users WHERE username = ?').get(lhxUsername);
  if (!lhxUser || !lhxVerifyPassword(lhxPassword, lhxUser.password)) {
    return lhxFail(res, 400, '用户名或密码错误');
  }
  if (lhxUser.status !== 1) return lhxFail(res, 403, '该账号已被禁用，请联系管理员');

  return lhxOk(res, { token: lhxCreateToken(lhxUser), user: lhxSafeUser(lhxUser) }, '登录成功');
});

// 个人资料（含收藏数、评论数）
router.get('/profile', lhxAuthRequired, (req, res) => {
  return lhxOk(res, {
    user: lhxSafeUser(req.lhxUser),
    stats: {
      favorites: lhxCount('SELECT COUNT(*) FROM lhx_favorites WHERE user_id = ?', req.lhxUser.id),
      comments: lhxCount('SELECT COUNT(*) FROM lhx_comments WHERE user_id = ?', req.lhxUser.id),
    },
  });
});

// 修改昵称 / 邮箱 / 头像
router.put('/profile', lhxAuthRequired, (req, res) => {
  const lhxNickname = lhxStr(req.body.nickname, 16);
  const lhxEmail = lhxStr(req.body.email, 60);
  const lhxAvatar = lhxStr(req.body.avatar, 80);

  if (!lhxNickname) return lhxFail(res, 400, '昵称不能为空');
  if (lhxEmail && !LHX_EMAIL_RE.test(lhxEmail)) return lhxFail(res, 400, '邮箱格式不正确');
  if (lhxAvatar && !/^images\/avatars\/avatar-[1-5]\.svg$/.test(lhxAvatar)) return lhxFail(res, 400, '头像不合法');

  lhxDb.prepare('UPDATE lhx_users SET nickname = ?, email = ?, avatar = ? WHERE id = ?')
    .run(lhxNickname, lhxEmail, lhxAvatar || req.lhxUser.avatar, req.lhxUser.id);

  const lhxUser = lhxDb.prepare('SELECT * FROM lhx_users WHERE id = ?').get(req.lhxUser.id);
  return lhxOk(res, lhxSafeUser(lhxUser), '资料已更新');
});

// 我的收藏列表
router.get('/favorites', lhxAuthRequired, (req, res) => {
  const lhxRows = lhxDb.prepare(`
    SELECT a.id, a.title, a.summary, a.cover, a.views, a.created_at AS createdAt,
           c.name AS categoryName, f.created_at AS favoriteAt
    FROM lhx_favorites f
    JOIN lhx_articles a ON a.id = f.article_id
    JOIN lhx_categories c ON c.id = a.category_id
    WHERE f.user_id = ?
    ORDER BY f.created_at DESC
  `).all(req.lhxUser.id);
  return lhxOk(res, lhxRows);
});

// 添加收藏
router.post('/favorites', lhxAuthRequired, (req, res) => {
  const lhxArticleId = lhxInt(req.body.articleId, 0, 0);
  if (!lhxArticleId) return lhxFail(res, 400, '文章 id 不合法');
  const lhxArticle = lhxDb.prepare('SELECT id FROM lhx_articles WHERE id = ? AND status = 1').get(lhxArticleId);
  if (!lhxArticle) return lhxFail(res, 404, '文章不存在');

  lhxDb.prepare('INSERT OR IGNORE INTO lhx_favorites (user_id, article_id, created_at) VALUES (?, ?, ?)')
    .run(req.lhxUser.id, lhxArticleId, lhxNowText());
  return lhxOk(res, { articleId: lhxArticleId, favorited: true }, '已收藏');
});

// 取消收藏
router.delete('/favorites/:articleId', lhxAuthRequired, (req, res) => {
  const lhxArticleId = lhxInt(req.params.articleId, 0, 0);
  lhxDb.prepare('DELETE FROM lhx_favorites WHERE user_id = ? AND article_id = ?')
    .run(req.lhxUser.id, lhxArticleId);
  return lhxOk(res, { articleId: lhxArticleId, favorited: false }, '已取消收藏');
});

// 我的评论
router.get('/comments', lhxAuthRequired, (req, res) => {
  const lhxRows = lhxDb.prepare(`
    SELECT c.id, c.content, c.created_at AS createdAt, a.id AS articleId, a.title AS articleTitle
    FROM lhx_comments c
    JOIN lhx_articles a ON a.id = c.article_id
    WHERE c.user_id = ?
    ORDER BY c.created_at DESC
    LIMIT 50
  `).all(req.lhxUser.id);
  return lhxOk(res, lhxRows);
});

module.exports = router;
