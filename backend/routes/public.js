/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/routes/public.js
 * 说明：前台公开接口（分类、列表、详情、搜索、评论、站点统计、图形验证码）
 */
const express = require('express');
const { lhxDb, lhxCount } = require('../db');
const { lhxOk, lhxFail, lhxInt, lhxStr } = require('../utils/response');
const { lhxAuthRequired } = require('../utils/auth');
const { lhxCreateCaptcha } = require('../utils/captcha');

const router = express.Router();

/** 本地时间文本（避免 toISOString 的 UTC 时差导致列表时间错乱） */
function lhxLocalNow() {
  const lhxDate = new Date();
  const lhxPad = (num) => String(num).padStart(2, '0');
  return `${lhxDate.getFullYear()}-${lhxPad(lhxDate.getMonth() + 1)}-${lhxPad(lhxDate.getDate())} ${lhxPad(lhxDate.getHours())}:${lhxPad(lhxDate.getMinutes())}:${lhxPad(lhxDate.getSeconds())}`;
}

/** 列表字段统一映射，保证前端拿到一致的驼峰字段 */
const LHX_LIST_FIELDS = `
  a.id, a.title, a.summary, a.cover, a.author, a.views, a.likes,
  a.created_at AS createdAt, c.name AS categoryName, c.slug AS categorySlug
`;

function lhxMapList(rows) {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    summary: row.summary,
    cover: row.cover,
    author: row.author,
    views: row.views,
    likes: row.likes,
    createdAt: row.createdAt,
    categoryName: row.categoryName,
    categorySlug: row.categorySlug,
  }));
}

// 分类列表（含每个分类下已发布文章数量）
router.get('/categories', (req, res) => {
  const lhxRows = lhxDb.prepare(`
    SELECT c.id, c.name, c.slug, c.description, c.sort,
           (SELECT COUNT(*) FROM lhx_articles a WHERE a.category_id = c.id AND a.status = 1) AS count
    FROM lhx_categories c
    ORDER BY c.sort ASC, c.id ASC
  `).all();
  return lhxOk(res, lhxRows);
});

// 搜索结果（必须放在 /:id 之前，避免被动态参数吞掉）
router.get('/articles/search', (req, res) => {
  const lhxKw = lhxStr(req.query.kw, 50);
  const lhxPage = lhxInt(req.query.page, 1, 1);
  const lhxSize = lhxInt(req.query.size, 6, 1, 50);
  if (!lhxKw) return lhxOk(res, { total: 0, page: lhxPage, size: lhxSize, list: [] });

  const lhxLike = `%${lhxKw}%`;
  const lhxTotal = lhxCount(
    'SELECT COUNT(*) FROM lhx_articles a WHERE a.status = 1 AND (a.title LIKE ? OR a.summary LIKE ? OR a.content LIKE ?)',
    lhxLike, lhxLike, lhxLike
  );
  const lhxRows = lhxDb.prepare(`
    SELECT ${LHX_LIST_FIELDS}
    FROM lhx_articles a
    JOIN lhx_categories c ON c.id = a.category_id
    WHERE a.status = 1 AND (a.title LIKE ? OR a.summary LIKE ? OR a.content LIKE ?)
    ORDER BY a.created_at DESC
    LIMIT ? OFFSET ?
  `).all(lhxLike, lhxLike, lhxLike, lhxSize, (lhxPage - 1) * lhxSize);

  return lhxOk(res, { total: lhxTotal, page: lhxPage, size: lhxSize, kw: lhxKw, list: lhxMapList(lhxRows) });
});

// 资讯分页列表：支持分类筛选与排序
router.get('/articles', (req, res) => {
  const lhxPage = lhxInt(req.query.page, 1, 1);
  const lhxSize = lhxInt(req.query.size, 6, 1, 50);
  const lhxCategoryId = lhxInt(req.query.categoryId, 0, 0);
  const lhxSort = req.query.sort === 'hot' ? 'a.views DESC, a.id DESC' : 'a.created_at DESC, a.id DESC';

  const lhxWhere = ['a.status = 1'];
  const lhxParams = [];
  if (lhxCategoryId > 0) {
    lhxWhere.push('a.category_id = ?');
    lhxParams.push(lhxCategoryId);
  }
  const lhxWhereSql = `WHERE ${lhxWhere.join(' AND ')}`;

  const lhxTotal = lhxCount(`SELECT COUNT(*) FROM lhx_articles a ${lhxWhereSql}`, ...lhxParams);
  const lhxRows = lhxDb.prepare(`
    SELECT ${LHX_LIST_FIELDS}
    FROM lhx_articles a
    JOIN lhx_categories c ON c.id = a.category_id
    ${lhxWhereSql}
    ORDER BY ${lhxSort}
    LIMIT ? OFFSET ?
  `).all(...lhxParams, lhxSize, (lhxPage - 1) * lhxSize);

  return lhxOk(res, { total: lhxTotal, page: lhxPage, size: lhxSize, list: lhxMapList(lhxRows) });
});

// 资讯详情：按 id 查询并累加阅读量
router.get('/articles/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  if (!lhxId) return lhxFail(res, 400, '文章 id 不合法');

  const lhxRow = lhxDb.prepare(`
    SELECT a.*, c.name AS categoryName, c.slug AS categorySlug
    FROM lhx_articles a
    JOIN lhx_categories c ON c.id = a.category_id
    WHERE a.id = ? AND a.status = 1
  `).get(lhxId);
  if (!lhxRow) return lhxFail(res, 404, '文章不存在或已下线');

  lhxDb.prepare('UPDATE lhx_articles SET views = views + 1 WHERE id = ?').run(lhxId);

  return lhxOk(res, {
    id: lhxRow.id,
    title: lhxRow.title,
    summary: lhxRow.summary,
    content: lhxRow.content,
    cover: lhxRow.cover,
    author: lhxRow.author,
    views: lhxRow.views + 1,
    likes: lhxRow.likes,
    status: lhxRow.status,
    createdAt: lhxRow.created_at,
    updatedAt: lhxRow.updated_at,
    categoryId: lhxRow.category_id,
    categoryName: lhxRow.categoryName,
    categorySlug: lhxRow.categorySlug,
    commentCount: lhxCount('SELECT COUNT(*) FROM lhx_comments WHERE article_id = ? AND status = 1', lhxId),
    favoriteCount: lhxCount('SELECT COUNT(*) FROM lhx_favorites WHERE article_id = ?', lhxId),
  });
});

// 相关推荐：同分类下按阅读量取 4 篇
router.get('/articles/:id/related', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxArticle = lhxDb.prepare('SELECT category_id FROM lhx_articles WHERE id = ?').get(lhxId);
  if (!lhxArticle) return lhxFail(res, 404, '文章不存在');

  const lhxRows = lhxDb.prepare(`
    SELECT ${LHX_LIST_FIELDS}
    FROM lhx_articles a
    JOIN lhx_categories c ON c.id = a.category_id
    WHERE a.status = 1 AND a.category_id = ? AND a.id <> ?
    ORDER BY a.views DESC
    LIMIT 4
  `).all(lhxArticle.category_id, lhxId);

  return lhxOk(res, lhxMapList(lhxRows));
});

// 评论列表
router.get('/articles/:id/comments', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxRows = lhxDb.prepare(`
    SELECT c.id, c.content, c.created_at AS createdAt, u.nickname, u.avatar, u.username
    FROM lhx_comments c
    JOIN lhx_users u ON u.id = c.user_id
    WHERE c.article_id = ? AND c.status = 1
    ORDER BY c.created_at DESC, c.id DESC
  `).all(lhxId);
  return lhxOk(res, lhxRows);
});

// 发表评论（需登录）
router.post('/articles/:id/comments', lhxAuthRequired, (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxContent = lhxStr(req.body.content, 200);
  if (!lhxId) return lhxFail(res, 400, '文章 id 不合法');
  if (lhxContent.length < 2) return lhxFail(res, 400, '评论至少 2 个字符');

  const lhxArticle = lhxDb.prepare('SELECT id FROM lhx_articles WHERE id = ? AND status = 1').get(lhxId);
  if (!lhxArticle) return lhxFail(res, 404, '文章不存在');

  const lhxTime = lhxLocalNow();
  const lhxResult = lhxDb.prepare(
    'INSERT INTO lhx_comments (article_id, user_id, content, status, created_at) VALUES (?, ?, ?, 1, ?)'
  ).run(lhxId, req.lhxUser.id, lhxContent, lhxTime);

  return lhxOk(res, {
    id: Number(lhxResult.lastInsertRowid),
    content: lhxContent,
    createdAt: lhxTime,
    nickname: req.lhxUser.nickname,
    avatar: req.lhxUser.avatar,
  }, '评论发表成功');
});

// 站点统计（首页数字滚动使用真实数据）
router.get('/stats/site', (req, res) => {
  return lhxOk(res, {
    articles: lhxCount('SELECT COUNT(*) FROM lhx_articles WHERE status = 1'),
    categories: lhxCount('SELECT COUNT(*) FROM lhx_categories'),
    users: lhxCount('SELECT COUNT(*) FROM lhx_users'),
    comments: lhxCount('SELECT COUNT(*) FROM lhx_comments WHERE status = 1'),
    views: lhxCount('SELECT COALESCE(SUM(views), 0) FROM lhx_articles WHERE status = 1'),
  });
});

// 图形验证码（SVG 由服务端生成，本地无外链）
router.get('/captcha', (req, res) => {
  return lhxOk(res, lhxCreateCaptcha());
});

module.exports = router;
