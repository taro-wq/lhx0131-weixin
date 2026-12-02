/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/routes/admin.js
 * 说明：后台管理接口（仪表盘统计 + 资讯/分类/用户/评论 的增删改查、搜索、分页）
 *       所有接口均经过 lhxAdminRequired 鉴权，未登录返回 401，非管理员返回 403
 */
const express = require('express');
const { lhxDb, lhxCount } = require('../db');
const { lhxOk, lhxFail, lhxInt, lhxStr } = require('../utils/response');
const { lhxAdminRequired, lhxHashPassword } = require('../utils/auth');

const router = express.Router();
router.use(lhxAdminRequired);

const LHX_USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_]{2,15}$/;
const LHX_PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d)\S{6,20}$/;
const LHX_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LHX_COVER_RE = /^images\/covers\/cover-[1-6]\.svg$/;

function lhxNowText() {
  const lhxDate = new Date();
  const lhxPad = (num) => String(num).padStart(2, '0');
  return `${lhxDate.getFullYear()}-${lhxPad(lhxDate.getMonth() + 1)}-${lhxPad(lhxDate.getDate())} ${lhxPad(lhxDate.getHours())}:${lhxPad(lhxDate.getMinutes())}:${lhxPad(lhxDate.getSeconds())}`;
}

function lhxPaging(query, defaultSize = 8) {
  return {
    page: lhxInt(query.page, 1, 1),
    size: lhxInt(query.size, defaultSize, 1, 50),
  };
}

// ==================== 仪表盘统计 ====================
router.get('/stat/overview', (req, res) => {
  const lhxToday = lhxDb.prepare("SELECT date('now','localtime') AS d").get().d;

  const lhxCards = {
    articles: lhxCount('SELECT COUNT(*) FROM lhx_articles'),
    published: lhxCount('SELECT COUNT(*) FROM lhx_articles WHERE status = 1'),
    categories: lhxCount('SELECT COUNT(*) FROM lhx_categories'),
    users: lhxCount('SELECT COUNT(*) FROM lhx_users'),
    comments: lhxCount('SELECT COUNT(*) FROM lhx_comments'),
    views: lhxCount('SELECT COALESCE(SUM(views), 0) FROM lhx_articles'),
    todayArticles: lhxCount('SELECT COUNT(*) FROM lhx_articles WHERE substr(created_at, 1, 10) = ?', lhxToday),
    todayUsers: lhxCount('SELECT COUNT(*) FROM lhx_users WHERE substr(created_at, 1, 10) = ?', lhxToday),
  };

  // 各分类文章数量（饼图）
  const lhxCategoryDist = lhxDb.prepare(`
    SELECT c.name, COUNT(a.id) AS value
    FROM lhx_categories c
    LEFT JOIN lhx_articles a ON a.category_id = c.id
    GROUP BY c.id
    ORDER BY c.sort ASC
  `).all();

  // 近 7 天新增文章 / 新增用户（折线图）
  const lhxDays = [];
  for (let i = 6; i >= 0; i -= 1) {
    const lhxDate = new Date();
    lhxDate.setDate(lhxDate.getDate() - i);
    const lhxDay = `${lhxDate.getFullYear()}-${String(lhxDate.getMonth() + 1).padStart(2, '0')}-${String(lhxDate.getDate()).padStart(2, '0')}`;
    lhxDays.push({
      date: lhxDay,
      articles: lhxCount('SELECT COUNT(*) FROM lhx_articles WHERE substr(created_at, 1, 10) = ?', lhxDay),
      users: lhxCount('SELECT COUNT(*) FROM lhx_users WHERE substr(created_at, 1, 10) = ?', lhxDay),
    });
  }

  // 阅读量 Top5（条形图 / 列表）
  const lhxTopArticles = lhxDb.prepare(`
    SELECT id, title, views FROM lhx_articles ORDER BY views DESC LIMIT 5
  `).all();

  return lhxOk(res, { cards: lhxCards, categoryDist: lhxCategoryDist, last7days: lhxDays, topArticles: lhxTopArticles });
});

// ==================== 资讯管理 ====================
router.get('/articles', (req, res) => {
  const { page, size } = lhxPaging(req.query);
  const lhxKw = lhxStr(req.query.kw, 50);
  const lhxCategoryId = lhxInt(req.query.categoryId, 0, 0);

  const lhxWhere = ['1 = 1'];
  const lhxParams = [];
  if (lhxKw) {
    lhxWhere.push('(a.title LIKE ? OR a.summary LIKE ?)');
    lhxParams.push(`%${lhxKw}%`, `%${lhxKw}%`);
  }
  if (lhxCategoryId > 0) {
    lhxWhere.push('a.category_id = ?');
    lhxParams.push(lhxCategoryId);
  }
  const lhxWhereSql = `WHERE ${lhxWhere.join(' AND ')}`;

  const lhxTotal = lhxCount(`SELECT COUNT(*) FROM lhx_articles a ${lhxWhereSql}`, ...lhxParams);
  const lhxRows = lhxDb.prepare(`
    SELECT a.*, c.name AS categoryName
    FROM lhx_articles a
    LEFT JOIN lhx_categories c ON c.id = a.category_id
    ${lhxWhereSql}
    ORDER BY a.id DESC
    LIMIT ? OFFSET ?
  `).all(...lhxParams, size, (page - 1) * size);

  return lhxOk(res, { total: lhxTotal, page, size, list: lhxRows });
});

// 单篇详情（后台编辑回显）
router.get('/articles/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxRow = lhxDb.prepare(`
    SELECT a.*, c.name AS categoryName
    FROM lhx_articles a
    LEFT JOIN lhx_categories c ON c.id = a.category_id
    WHERE a.id = ?
  `).get(lhxId);
  if (!lhxRow) return lhxFail(res, 404, '文章不存在');
  return lhxOk(res, lhxRow);
});

function lhxValidateArticle(body) {
  const lhxTitle = lhxStr(body.title, 80);
  const lhxSummary = lhxStr(body.summary, 200);
  const lhxContent = typeof body.content === 'string' ? body.content.trim() : '';
  const lhxCategoryId = lhxInt(body.categoryId, 0, 0);
  const lhxCover = lhxStr(body.cover, 80) || 'images/covers/cover-1.svg';
  const lhxAuthor = lhxStr(body.author, 30) || '微信团队';
  const lhxStatus = Number(body.status) === 0 ? 0 : 1;

  if (lhxTitle.length < 2) return { error: '标题至少 2 个字符' };
  if (lhxSummary.length < 5) return { error: '摘要至少 5 个字符' };
  if (lhxContent.length < 10) return { error: '正文至少 10 个字符' };
  if (lhxContent.length > 20000) return { error: '正文过长（不超过 20000 字符）' };
  if (!lhxCover.match(LHX_COVER_RE)) return { error: '封面路径不合法' };
  const lhxCategory = lhxDb.prepare('SELECT id FROM lhx_categories WHERE id = ?').get(lhxCategoryId);
  if (!lhxCategory) return { error: '所属分类不存在' };

  return {
    value: { title: lhxTitle, summary: lhxSummary, content: lhxContent, categoryId: lhxCategoryId, cover: lhxCover, author: lhxAuthor, status: lhxStatus },
  };
}

router.post('/articles', (req, res) => {
  const lhxCheck = lhxValidateArticle(req.body);
  if (lhxCheck.error) return lhxFail(res, 400, lhxCheck.error);
  const { title, summary, content, categoryId, cover, author, status } = lhxCheck.value;
  const lhxTime = lhxNowText();

  const lhxResult = lhxDb.prepare(`
    INSERT INTO lhx_articles (title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?)
  `).run(title, summary, content, cover, categoryId, author, status, lhxTime, lhxTime);

  return lhxOk(res, { id: Number(lhxResult.lastInsertRowid) }, '新增成功');
});

router.put('/articles/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_articles WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '文章不存在');

  const lhxCheck = lhxValidateArticle(req.body);
  if (lhxCheck.error) return lhxFail(res, 400, lhxCheck.error);
  const { title, summary, content, categoryId, cover, author, status } = lhxCheck.value;

  lhxDb.prepare(`
    UPDATE lhx_articles
    SET title = ?, summary = ?, content = ?, cover = ?, category_id = ?, author = ?, status = ?, updated_at = ?
    WHERE id = ?
  `).run(title, summary, content, cover, categoryId, author, status, lhxNowText(), lhxId);

  return lhxOk(res, { id: lhxId }, '修改成功');
});

router.delete('/articles/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_articles WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '文章不存在');
  lhxDb.prepare('DELETE FROM lhx_articles WHERE id = ?').run(lhxId);
  return lhxOk(res, { id: lhxId }, '删除成功');
});

// ==================== 分类管理 ====================
router.get('/categories', (req, res) => {
  const { page, size } = lhxPaging(req.query);
  const lhxKw = lhxStr(req.query.kw, 50);

  const lhxWhereSql = lhxKw ? 'WHERE c.name LIKE ? OR c.slug LIKE ?' : '';
  const lhxParams = lhxKw ? [`%${lhxKw}%`, `%${lhxKw}%`] : [];

  const lhxTotal = lhxCount(`SELECT COUNT(*) FROM lhx_categories c ${lhxWhereSql}`, ...lhxParams);
  const lhxRows = lhxDb.prepare(`
    SELECT c.*, (SELECT COUNT(*) FROM lhx_articles a WHERE a.category_id = c.id) AS articleCount
    FROM lhx_categories c
    ${lhxWhereSql}
    ORDER BY c.sort ASC, c.id ASC
    LIMIT ? OFFSET ?
  `).all(...lhxParams, size, (page - 1) * size);

  return lhxOk(res, { total: lhxTotal, page, size, list: lhxRows });
});

function lhxValidateCategory(body) {
  const lhxName = lhxStr(body.name, 20);
  const lhxSlug = lhxStr(body.slug, 30);
  const lhxDescription = lhxStr(body.description, 100);
  const lhxSort = lhxInt(body.sort, 0, 0, 999);

  if (lhxName.length < 2) return { error: '分类名称至少 2 个字符' };
  if (!/^[a-z][a-z0-9-]{1,29}$/.test(lhxSlug)) return { error: '英文标识需为小写字母开头，可含数字与中划线' };
  return { value: { name: lhxName, slug: lhxSlug, description: lhxDescription, sort: lhxSort } };
}

router.post('/categories', (req, res) => {
  const lhxCheck = lhxValidateCategory(req.body);
  if (lhxCheck.error) return lhxFail(res, 400, lhxCheck.error);
  const { name, slug, description, sort } = lhxCheck.value;

  const lhxDup = lhxDb.prepare('SELECT id FROM lhx_categories WHERE name = ? OR slug = ?').get(name, slug);
  if (lhxDup) return lhxFail(res, 409, '分类名称或英文标识已存在');

  const lhxResult = lhxDb.prepare(
    'INSERT INTO lhx_categories (name, slug, description, sort, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(name, slug, description, sort, lhxNowText());

  return lhxOk(res, { id: Number(lhxResult.lastInsertRowid) }, '新增成功');
});

router.put('/categories/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_categories WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '分类不存在');

  const lhxCheck = lhxValidateCategory(req.body);
  if (lhxCheck.error) return lhxFail(res, 400, lhxCheck.error);
  const { name, slug, description, sort } = lhxCheck.value;

  const lhxDup = lhxDb.prepare('SELECT id FROM lhx_categories WHERE (name = ? OR slug = ?) AND id <> ?').get(name, slug, lhxId);
  if (lhxDup) return lhxFail(res, 409, '分类名称或英文标识已被占用');

  lhxDb.prepare('UPDATE lhx_categories SET name = ?, slug = ?, description = ?, sort = ? WHERE id = ?')
    .run(name, slug, description, sort, lhxId);
  return lhxOk(res, { id: lhxId }, '修改成功');
});

router.delete('/categories/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_categories WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '分类不存在');

  const lhxUsed = lhxCount('SELECT COUNT(*) FROM lhx_articles WHERE category_id = ?', lhxId);
  if (lhxUsed > 0) return lhxFail(res, 409, `该分类下还有 ${lhxUsed} 篇文章，请先迁移或删除`);

  lhxDb.prepare('DELETE FROM lhx_categories WHERE id = ?').run(lhxId);
  return lhxOk(res, { id: lhxId }, '删除成功');
});

// ==================== 用户管理 ====================
router.get('/users', (req, res) => {
  const { page, size } = lhxPaging(req.query);
  const lhxKw = lhxStr(req.query.kw, 50);
  const lhxRole = req.query.role === 'admin' ? 'admin' : (req.query.role === 'user' ? 'user' : '');

  const lhxWhere = ['1 = 1'];
  const lhxParams = [];
  if (lhxKw) {
    lhxWhere.push('(username LIKE ? OR nickname LIKE ? OR email LIKE ?)');
    lhxParams.push(`%${lhxKw}%`, `%${lhxKw}%`, `%${lhxKw}%`);
  }
  if (lhxRole) {
    lhxWhere.push('role = ?');
    lhxParams.push(lhxRole);
  }
  const lhxWhereSql = `WHERE ${lhxWhere.join(' AND ')}`;

  const lhxTotal = lhxCount(`SELECT COUNT(*) FROM lhx_users ${lhxWhereSql}`, ...lhxParams);
  const lhxRows = lhxDb.prepare(`
    SELECT id, username, nickname, email, avatar, role, status, created_at
    FROM lhx_users
    ${lhxWhereSql}
    ORDER BY id DESC
    LIMIT ? OFFSET ?
  `).all(...lhxParams, size, (page - 1) * size);

  return lhxOk(res, { total: lhxTotal, page, size, list: lhxRows });
});

router.post('/users', (req, res) => {
  const lhxUsername = lhxStr(req.body.username, 16);
  const lhxPassword = typeof req.body.password === 'string' ? req.body.password : '';
  const lhxNickname = lhxStr(req.body.nickname, 16) || lhxUsername;
  const lhxEmail = lhxStr(req.body.email, 60);
  const lhxRole = req.body.role === 'admin' ? 'admin' : 'user';

  if (!LHX_USERNAME_RE.test(lhxUsername)) return lhxFail(res, 400, '用户名需以字母开头，3-16 位字母、数字或下划线');
  if (!LHX_PASSWORD_RE.test(lhxPassword)) return lhxFail(res, 400, '密码需 6-20 位，且同时包含字母和数字');
  if (lhxEmail && !LHX_EMAIL_RE.test(lhxEmail)) return lhxFail(res, 400, '邮箱格式不正确');
  if (lhxDb.prepare('SELECT id FROM lhx_users WHERE username = ?').get(lhxUsername)) {
    return lhxFail(res, 409, '用户名已存在');
  }

  const lhxResult = lhxDb.prepare(`
    INSERT INTO lhx_users (username, password, nickname, email, avatar, role, status, created_at)
    VALUES (?, ?, ?, ?, 'images/avatars/avatar-2.svg', ?, 1, ?)
  `).run(lhxUsername, lhxHashPassword(lhxPassword), lhxNickname, lhxEmail, lhxRole, lhxNowText());

  return lhxOk(res, { id: Number(lhxResult.lastInsertRowid) }, '新增成功');
});

router.put('/users/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxExists = lhxDb.prepare('SELECT * FROM lhx_users WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '用户不存在');

  const lhxNickname = lhxStr(req.body.nickname, 16);
  const lhxEmail = lhxStr(req.body.email, 60);
  const lhxRole = req.body.role === 'admin' ? 'admin' : 'user';
  const lhxStatus = Number(req.body.status) === 0 ? 0 : 1;
  const lhxNewPassword = typeof req.body.password === 'string' ? req.body.password : '';

  if (!lhxNickname) return lhxFail(res, 400, '昵称不能为空');
  if (lhxEmail && !LHX_EMAIL_RE.test(lhxEmail)) return lhxFail(res, 400, '邮箱格式不正确');
  if (lhxNewPassword && !LHX_PASSWORD_RE.test(lhxNewPassword)) {
    return lhxFail(res, 400, '新密码需 6-20 位，且同时包含字母和数字');
  }
  if (lhxId === req.lhxUser.id && lhxStatus === 0) return lhxFail(res, 400, '不能禁用当前登录的管理员账号');

  if (lhxNewPassword) {
    lhxDb.prepare('UPDATE lhx_users SET nickname = ?, email = ?, role = ?, status = ?, password = ? WHERE id = ?')
      .run(lhxNickname, lhxEmail, lhxRole, lhxStatus, lhxHashPassword(lhxNewPassword), lhxId);
  } else {
    lhxDb.prepare('UPDATE lhx_users SET nickname = ?, email = ?, role = ?, status = ? WHERE id = ?')
      .run(lhxNickname, lhxEmail, lhxRole, lhxStatus, lhxId);
  }
  return lhxOk(res, { id: lhxId }, '修改成功');
});

router.delete('/users/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  if (lhxId === req.lhxUser.id) return lhxFail(res, 400, '不能删除当前登录账号');
  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_users WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '用户不存在');

  lhxDb.prepare('DELETE FROM lhx_users WHERE id = ?').run(lhxId);
  return lhxOk(res, { id: lhxId }, '删除成功');
});

// ==================== 评论管理 ====================
router.get('/comments', (req, res) => {
  const { page, size } = lhxPaging(req.query);
  const lhxKw = lhxStr(req.query.kw, 50);
  const lhxStatus = req.query.status === '0' ? 0 : (req.query.status === '1' ? 1 : -1);

  const lhxWhere = ['1 = 1'];
  const lhxParams = [];
  if (lhxKw) {
    lhxWhere.push('(c.content LIKE ? OR u.nickname LIKE ? OR a.title LIKE ?)');
    lhxParams.push(`%${lhxKw}%`, `%${lhxKw}%`, `%${lhxKw}%`);
  }
  if (lhxStatus !== -1) {
    lhxWhere.push('c.status = ?');
    lhxParams.push(lhxStatus);
  }
  const lhxWhereSql = `WHERE ${lhxWhere.join(' AND ')}`;

  const lhxTotal = lhxCount(`
    SELECT COUNT(*) FROM lhx_comments c
    JOIN lhx_users u ON u.id = c.user_id
    JOIN lhx_articles a ON a.id = c.article_id
    ${lhxWhereSql}
  `, ...lhxParams);

  const lhxRows = lhxDb.prepare(`
    SELECT c.id, c.content, c.status, c.created_at AS createdAt,
           u.nickname, a.id AS articleId, a.title AS articleTitle
    FROM lhx_comments c
    JOIN lhx_users u ON u.id = c.user_id
    JOIN lhx_articles a ON a.id = c.article_id
    ${lhxWhereSql}
    ORDER BY c.id DESC
    LIMIT ? OFFSET ?
  `).all(...lhxParams, size, (page - 1) * size);

  return lhxOk(res, { total: lhxTotal, page, size, list: lhxRows });
});

router.put('/comments/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxStatus = Number(req.body.status) === 0 ? 0 : 1;
  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_comments WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '评论不存在');
  lhxDb.prepare('UPDATE lhx_comments SET status = ? WHERE id = ?').run(lhxStatus, lhxId);
  return lhxOk(res, { id: lhxId, status: lhxStatus }, '状态已更新');
});

router.delete('/comments/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_comments WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '评论不存在');
  lhxDb.prepare('DELETE FROM lhx_comments WHERE id = ?').run(lhxId);
  return lhxOk(res, { id: lhxId }, '删除成功');
});

// ==================== 联系人管理 ====================
router.get('/contacts', (req, res) => {
  const { page, size } = lhxPaging(req.query);
  const lhxKw = lhxStr(req.query.kw, 50);
  const lhxKind = lhxStr(req.query.kind, 20);

  const lhxWhere = ['1 = 1'];
  const lhxParams = [];
  if (lhxKw) {
    lhxWhere.push('(c.nickname LIKE ? OR c.remark LIKE ? OR c.wechat_id LIKE ?)');
    lhxParams.push(`%${lhxKw}%`, `%${lhxKw}%`, `%${lhxKw}%`);
  }
  if (lhxKind) {
    lhxWhere.push('c.kind = ?');
    lhxParams.push(lhxKind);
  }
  const lhxWhereSql = `WHERE ${lhxWhere.join(' AND ')}`;

  const lhxTotal = lhxCount(`SELECT COUNT(*) FROM lhx_contacts c ${lhxWhereSql}`, ...lhxParams);
  const lhxRows = lhxDb.prepare(`
    SELECT c.*,
           (SELECT COUNT(*) FROM lhx_conversations v WHERE v.contact_id = c.id) AS conversationCount,
           (SELECT COUNT(*) FROM lhx_messages m
              JOIN lhx_conversations v2 ON v2.id = m.conversation_id
             WHERE v2.contact_id = c.id) AS messageCount
    FROM lhx_contacts c
    ${lhxWhereSql}
    ORDER BY c.starred DESC, c.letter ASC, c.id ASC
    LIMIT ? OFFSET ?
  `).all(...lhxParams, size, (page - 1) * size);

  return lhxOk(res, { total: lhxTotal, page, size, list: lhxRows });
});

function lhxValidateContact(body) {
  const lhxNickname = lhxStr(body.nickname, 30);
  const lhxWechatId = lhxStr(body.wechatId, 30);
  const lhxRemark = lhxStr(body.remark, 30);
  const lhxAvatar = lhxStr(body.avatar, 80) || 'images/avatars/avatar-1.svg';
  const lhxKind = ['person', 'group', 'official', 'helper'].includes(body.kind) ? body.kind : 'person';
  const lhxMemberCount = lhxInt(body.memberCount, 0, 0, 5000);
  const lhxRegion = lhxStr(body.region, 30);
  const lhxSignature = lhxStr(body.signature, 60);
  const lhxPhone = lhxStr(body.phone, 20);
  const lhxEmail = lhxStr(body.email, 60);
  const lhxTags = lhxStr(body.tags, 60);
  const lhxLetter = /^[A-Z]$/.test(body.letter) ? body.letter : '#';
  const lhxStarred = Number(body.starred) === 1 ? 1 : 0;

  if (lhxNickname.length < 1) return { error: '昵称不能为空' };
  if (!/^[a-zA-Z0-9_@.-]{2,30}$/.test(lhxWechatId)) return { error: '微信号需为 2-30 位字母、数字或 _ @ . -' };
  if (!/^images\/avatars\/[a-z0-9-]+\.svg$/.test(lhxAvatar)) return { error: '头像路径不合法' };
  if (lhxEmail && !LHX_EMAIL_RE.test(lhxEmail)) return { error: '邮箱格式不正确' };

  return {
    value: {
      nickname: lhxNickname, wechatId: lhxWechatId, remark: lhxRemark, avatar: lhxAvatar,
      kind: lhxKind, memberCount: lhxMemberCount, region: lhxRegion, signature: lhxSignature,
      phone: lhxPhone, email: lhxEmail, tags: lhxTags, letter: lhxLetter, starred: lhxStarred,
    },
  };
}

router.post('/contacts', (req, res) => {
  const lhxCheck = lhxValidateContact(req.body);
  if (lhxCheck.error) return lhxFail(res, 400, lhxCheck.error);
  const value = lhxCheck.value;

  const lhxDup = lhxDb.prepare('SELECT id FROM lhx_contacts WHERE owner_id = 2 AND wechat_id = ?').get(value.wechatId);
  if (lhxDup) return lhxFail(res, 409, '微信号已存在');

  const lhxResult = lhxDb.prepare(`
    INSERT INTO lhx_contacts
      (owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at)
    VALUES (2, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    value.wechatId, value.nickname, value.remark, value.avatar, value.kind, value.memberCount,
    value.region, value.signature, value.phone, value.email, value.tags, value.letter,
    value.starred, lhxNowText()
  );

  return lhxOk(res, { id: Number(lhxResult.lastInsertRowid) }, '新增成功');
});

router.put('/contacts/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_contacts WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '联系人不存在');

  const lhxCheck = lhxValidateContact(req.body);
  if (lhxCheck.error) return lhxFail(res, 400, lhxCheck.error);
  const value = lhxCheck.value;

  const lhxDup = lhxDb.prepare('SELECT id FROM lhx_contacts WHERE wechat_id = ? AND id <> ?').get(value.wechatId, lhxId);
  if (lhxDup) return lhxFail(res, 409, '微信号已被占用');

  lhxDb.prepare(`
    UPDATE lhx_contacts
    SET wechat_id = ?, nickname = ?, remark = ?, avatar = ?, kind = ?, member_count = ?,
        region = ?, signature = ?, phone = ?, email = ?, tags = ?, letter = ?, starred = ?
    WHERE id = ?
  `).run(
    value.wechatId, value.nickname, value.remark, value.avatar, value.kind, value.memberCount,
    value.region, value.signature, value.phone, value.email, value.tags, value.letter,
    value.starred, lhxId
  );
  return lhxOk(res, { id: lhxId }, '修改成功');
});

router.delete('/contacts/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxExists = lhxDb.prepare('SELECT id FROM lhx_contacts WHERE id = ?').get(lhxId);
  if (!lhxExists) return lhxFail(res, 404, '联系人不存在');

  lhxDb.prepare('DELETE FROM lhx_messages WHERE conversation_id IN (SELECT id FROM lhx_conversations WHERE contact_id = ?)').run(lhxId);
  lhxDb.prepare('DELETE FROM lhx_conversations WHERE contact_id = ?').run(lhxId);
  lhxDb.prepare('DELETE FROM lhx_contacts WHERE id = ?').run(lhxId);
  return lhxOk(res, { id: lhxId }, '删除成功');
});

module.exports = router;
