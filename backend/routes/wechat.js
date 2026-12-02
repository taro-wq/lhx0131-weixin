/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/routes/wechat.js
 * 说明：微信桌面客户端业务接口
 *       联系人、会话、聊天消息、朋友圈、点赞与评论、全局搜索
 *       演示账号（demo，id=2）作为当前登录人的通讯录归属者
 */
const express = require('express');
const { lhxDb, lhxCount } = require('../db');
const { lhxOk, lhxFail, lhxInt, lhxStr } = require('../utils/response');
const { lhxAuthRequired, lhxParseToken, lhxReadToken } = require('../utils/auth');

const router = express.Router();

const LHX_OWNER_ID = 2;          // demo 账号：通讯录与会话的归属者
const LHX_MSG_TYPES = ['text', 'image', 'sticker', 'file'];

function lhxNowText() {
  const lhxDate = new Date();
  const lhxPad = (num) => String(num).padStart(2, '0');
  return `${lhxDate.getFullYear()}-${lhxPad(lhxDate.getMonth() + 1)}-${lhxPad(lhxDate.getDate())} ${lhxPad(lhxDate.getHours())}:${lhxPad(lhxDate.getMinutes())}:${lhxPad(lhxDate.getSeconds())}`;
}

function lhxParseExtra(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

/** 可选登录：未登录时返回 null，不拦截请求 */
function lhxCurrentUser(req) {
  const lhxData = lhxParseToken(lhxReadToken(req));
  if (!lhxData) return null;
  return lhxDb.prepare('SELECT id, nickname, avatar, role FROM lhx_users WHERE id = ? AND status = 1').get(lhxData.id) || null;
}

/** 会话列表时间：今天显示时分，昨天显示“昨天”，更早显示日期 */
function lhxTimeText(value) {
  if (!value) return '';
  const lhxDate = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(lhxDate.getTime())) return String(value).slice(5, 16);
  const lhxNow = new Date();
  const lhxPad = (num) => String(num).padStart(2, '0');
  const lhxHm = `${lhxPad(lhxDate.getHours())}:${lhxPad(lhxDate.getMinutes())}`;
  const lhxTodayStart = new Date(lhxNow.getFullYear(), lhxNow.getMonth(), lhxNow.getDate()).getTime();
  const lhxTime = lhxDate.getTime();
  if (lhxTime >= lhxTodayStart) return lhxHm;
  if (lhxTime >= lhxTodayStart - 86400000) return `昨天 ${lhxHm}`;
  if (lhxDate.getFullYear() === lhxNow.getFullYear()) return `${lhxDate.getMonth() + 1}月${lhxDate.getDate()}日`;
  return `${lhxDate.getFullYear()}年${lhxDate.getMonth() + 1}月${lhxDate.getDate()}日`;
}

/** 朋友圈时间：刚刚 / X 分钟前 / X 小时前 / 昨天 / 日期 */
function lhxAgoText(value) {
  if (!value) return '';
  const lhxDate = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(lhxDate.getTime())) return String(value).slice(0, 16);
  const lhxDiff = Date.now() - lhxDate.getTime();
  if (lhxDiff < 60000) return '刚刚';
  if (lhxDiff < 3600000) return `${Math.floor(lhxDiff / 60000)} 分钟前`;
  if (lhxDiff < 86400000) return `${Math.floor(lhxDiff / 3600000)} 小时前`;
  const lhxPad = (num) => String(num).padStart(2, '0');
  if (lhxDiff < 172800000) return `昨天 ${lhxPad(lhxDate.getHours())}:${lhxPad(lhxDate.getMinutes())}`;
  return `${lhxDate.getMonth() + 1}月${lhxDate.getDate()}日`;
}

function lhxMapContact(row) {
  return {
    id: row.id,
    wechatId: row.wechat_id,
    nickname: row.nickname,
    remark: row.remark,
    displayName: row.remark || row.nickname,
    avatar: row.avatar,
    kind: row.kind,
    memberCount: row.member_count,
    region: row.region,
    signature: row.signature,
    phone: row.phone,
    email: row.email,
    tags: row.tags ? row.tags.split(',') : [],
    letter: row.letter || '#',
    starred: row.starred === 1,
    conversationId: row.conversationId || null,
  };
}

function lhxConversationName(row) {
  return row.kind === 'group' ? row.nickname : (row.remark || row.nickname);
}

function lhxMapConversation(row) {
  return {
    id: row.id,
    contactId: row.contact_id,
    name: lhxConversationName(row),
    avatar: row.avatar,
    kind: row.kind,
    memberCount: row.member_count,
    lastMessage: row.last_message,
    lastTime: row.last_time,
    timeText: lhxTimeText(row.last_time),
    unread: row.unread,
    pinned: row.pinned === 1,
    muted: row.muted === 1,
  };
}

function lhxMapMessage(row, lhxSelf) {
  const lhxIsMe = row.sender === 'me';
  return {
    id: row.id,
    sender: row.sender,
    senderName: lhxIsMe ? (lhxSelf ? lhxSelf.nickname : '我') : (row.sender_name || ''),
    senderAvatar: lhxIsMe
      ? (lhxSelf ? lhxSelf.avatar : 'images/avatars/avatar-2.svg')
      : (row.sender_avatar || ''),
    type: row.content_type,
    content: row.content,
    extra: lhxParseExtra(row.extra),
    createdAt: row.created_at,
    timeText: lhxTimeText(row.created_at),
  };
}

// ==================== 通讯录 ====================
router.get('/contacts', (req, res) => {
  const lhxKw = lhxStr(req.query.kw, 30);
  const lhxWhere = ["c.owner_id = ?", "c.kind IN ('person', 'group')"];
  const lhxParams = [LHX_OWNER_ID];
  if (lhxKw) {
    lhxWhere.push('(c.nickname LIKE ? OR c.remark LIKE ? OR c.wechat_id LIKE ? OR c.tags LIKE ?)');
    lhxParams.push(`%${lhxKw}%`, `%${lhxKw}%`, `%${lhxKw}%`, `%${lhxKw}%`);
  }
  const lhxRows = lhxDb.prepare(`
    SELECT c.*, v.id AS conversationId
    FROM lhx_contacts c
    LEFT JOIN lhx_conversations v ON v.contact_id = c.id AND v.owner_id = c.owner_id
    WHERE ${lhxWhere.join(' AND ')}
    ORDER BY c.starred DESC, c.letter ASC, c.nickname ASC
  `).all(...lhxParams);

  return lhxOk(res, { total: lhxRows.length, list: lhxRows.map(lhxMapContact) });
});

router.get('/contacts/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxRow = lhxDb.prepare(`
    SELECT c.*, v.id AS conversationId
    FROM lhx_contacts c
    LEFT JOIN lhx_conversations v ON v.contact_id = c.id AND v.owner_id = c.owner_id
    WHERE c.id = ? AND c.owner_id = ?
  `).get(lhxId, LHX_OWNER_ID);
  if (!lhxRow) return lhxFail(res, 404, '联系人不存在');

  const lhxContact = lhxMapContact(lhxRow);
  lhxContact.commonGroups = lhxDb.prepare(`
    SELECT id, nickname, avatar FROM lhx_contacts
    WHERE owner_id = ? AND kind = 'group' ORDER BY id ASC LIMIT 3
  `).all(LHX_OWNER_ID);
  return lhxOk(res, lhxContact);
});

// ==================== 会话与消息 ====================
router.get('/conversations', (req, res) => {
  const lhxRows = lhxDb.prepare(`
    SELECT v.*, c.nickname, c.remark, c.avatar, c.kind, c.member_count
    FROM lhx_conversations v
    JOIN lhx_contacts c ON c.id = v.contact_id
    WHERE v.owner_id = ?
    ORDER BY v.pinned DESC, v.last_time DESC, v.id DESC
  `).all(LHX_OWNER_ID);

  return lhxOk(res, {
    total: lhxRows.length,
    unread: lhxRows.reduce((sum, row) => sum + (row.unread || 0), 0),
    list: lhxRows.map(lhxMapConversation),
  });
});

// 按联系人开启会话（已存在则直接返回）
router.post('/conversations', (req, res) => {
  const lhxContactId = lhxInt(req.body.contactId, 0, 0);
  const lhxContact = lhxDb.prepare(
    'SELECT id, nickname FROM lhx_contacts WHERE id = ? AND owner_id = ?'
  ).get(lhxContactId, LHX_OWNER_ID);
  if (!lhxContact) return lhxFail(res, 404, '联系人不存在');

  let lhxConversation = lhxDb.prepare(
    'SELECT id FROM lhx_conversations WHERE owner_id = ? AND contact_id = ?'
  ).get(LHX_OWNER_ID, lhxContactId);
  if (!lhxConversation) {
    const lhxResult = lhxDb.prepare(`
      INSERT INTO lhx_conversations (owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at)
      VALUES (?, ?, '', ?, 0, 0, 0, ?)
    `).run(LHX_OWNER_ID, lhxContactId, lhxNowText(), lhxNowText());
    lhxConversation = { id: Number(lhxResult.lastInsertRowid) };
  }
  return lhxOk(res, { id: lhxConversation.id }, '会话已打开');
});

router.get('/conversations/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxRow = lhxDb.prepare(`
    SELECT v.*, c.nickname, c.remark, c.avatar, c.kind, c.member_count,
           c.region, c.signature, c.wechat_id
    FROM lhx_conversations v
    JOIN lhx_contacts c ON c.id = v.contact_id
    WHERE v.id = ? AND v.owner_id = ?
  `).get(lhxId, LHX_OWNER_ID);
  if (!lhxRow) return lhxFail(res, 404, '会话不存在');

  return lhxOk(res, {
    conversation: lhxMapConversation(lhxRow),
    contact: {
      id: lhxRow.contact_id,
      wechatId: lhxRow.wechat_id,
      nickname: lhxRow.nickname,
      remark: lhxRow.remark,
      avatar: lhxRow.avatar,
      kind: lhxRow.kind,
      memberCount: lhxRow.member_count,
      region: lhxRow.region,
      signature: lhxRow.signature,
    },
  });
});

router.get('/conversations/:id/messages', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxLimit = lhxInt(req.query.limit, 40, 1, 100);
  const lhxBefore = lhxInt(req.query.before, 0, 0);

  const lhxConversation = lhxDb.prepare(
    'SELECT id FROM lhx_conversations WHERE id = ? AND owner_id = ?'
  ).get(lhxId, LHX_OWNER_ID);
  if (!lhxConversation) return lhxFail(res, 404, '会话不存在');

  const lhxWhere = ['conversation_id = ?'];
  const lhxParams = [lhxId];
  if (lhxBefore > 0) {
    lhxWhere.push('id < ?');
    lhxParams.push(lhxBefore);
  }
  const lhxRows = lhxDb.prepare(`
    SELECT * FROM lhx_messages
    WHERE ${lhxWhere.join(' AND ')}
    ORDER BY id DESC
    LIMIT ?
  `).all(...lhxParams, lhxLimit);

  const lhxSelf = lhxCurrentUser(req);
  const lhxHasMore = lhxRows.length === lhxLimit
    ? lhxCount('SELECT COUNT(*) FROM lhx_messages WHERE conversation_id = ? AND id < ?', lhxId, lhxRows[lhxRows.length - 1].id) > 0
    : false;

  return lhxOk(res, {
    hasMore: lhxHasMore,
    oldestId: lhxRows.length ? lhxRows[lhxRows.length - 1].id : 0,
    self: lhxSelf,
    list: lhxRows.reverse().map((row) => lhxMapMessage(row, lhxSelf)),
  });
});

router.post('/conversations/:id/messages', lhxAuthRequired, (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxType = LHX_MSG_TYPES.includes(req.body.type) ? req.body.type : 'text';
  const lhxContent = lhxStr(req.body.content, lhxType === 'text' ? 1000 : 200);
  const lhxExtra = req.body.extra && typeof req.body.extra === 'object' ? req.body.extra : null;

  if (!lhxContent) return lhxFail(res, 400, '消息内容不能为空');

  const lhxConversation = lhxDb.prepare(
    'SELECT * FROM lhx_conversations WHERE id = ? AND owner_id = ?'
  ).get(lhxId, LHX_OWNER_ID);
  if (!lhxConversation) return lhxFail(res, 404, '会话不存在');

  const lhxTime = lhxNowText();
  const lhxResult = lhxDb.prepare(`
    INSERT INTO lhx_messages (conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at)
    VALUES (?, 'me', ?, ?, ?, ?, ?, ?)
  `).run(
    lhxId, req.lhxUser.nickname, req.lhxUser.avatar, lhxType, lhxContent,
    lhxExtra ? JSON.stringify(lhxExtra) : null, lhxTime
  );

  const lhxSummary = lhxType === 'text'
    ? lhxContent
    : lhxType === 'image' ? '[图片]'
      : lhxType === 'sticker' ? '[表情]'
        : `[文件] ${lhxExtra && lhxExtra.name ? lhxExtra.name : lhxContent}`;

  lhxDb.prepare(
    'UPDATE lhx_conversations SET last_message = ?, last_time = ?, unread = 0 WHERE id = ?'
  ).run(lhxSummary, lhxTime, lhxId);

  const lhxRow = lhxDb.prepare('SELECT * FROM lhx_messages WHERE id = ?').get(Number(lhxResult.lastInsertRowid));
  return lhxOk(res, lhxMapMessage(lhxRow, req.lhxUser), '发送成功');
});

router.post('/conversations/:id/read', lhxAuthRequired, (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  lhxDb.prepare('UPDATE lhx_conversations SET unread = 0 WHERE id = ? AND owner_id = ?').run(lhxId, LHX_OWNER_ID);
  return lhxOk(res, { id: lhxId, unread: 0 }, '已读');
});

// ==================== 朋友圈 ====================
router.get('/moments', (req, res) => {
  const lhxPage = lhxInt(req.query.page, 1, 1);
  const lhxSize = lhxInt(req.query.size, 10, 1, 50);
  const lhxSelf = lhxCurrentUser(req);

  const lhxTotal = lhxCount('SELECT COUNT(*) FROM lhx_moments');
  const lhxRows = lhxDb.prepare(`
    SELECT m.*, u.nickname, u.avatar
    FROM lhx_moments m
    JOIN lhx_users u ON u.id = m.user_id
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT ? OFFSET ?
  `).all(lhxSize, (lhxPage - 1) * lhxSize);

  const lhxList = lhxRows.map((row) => {
    const lhxLikes = lhxDb.prepare(`
      SELECT l.user_id AS userId, u.nickname, u.avatar
      FROM lhx_moment_likes l JOIN lhx_users u ON u.id = l.user_id
      WHERE l.moment_id = ? ORDER BY l.id ASC
    `).all(row.id);
    const lhxComments = lhxDb.prepare(`
      SELECT c.id, c.user_id AS userId, c.content, c.created_at AS createdAt, u.nickname, u.avatar
      FROM lhx_moment_comments c JOIN lhx_users u ON u.id = c.user_id
      WHERE c.moment_id = ? ORDER BY c.id ASC
    `).all(row.id);
    return {
      id: row.id,
      content: row.content,
      images: row.images ? row.images.split(',') : [],
      location: row.location,
      createdAt: row.created_at,
      timeText: lhxAgoText(row.created_at),
      author: { id: row.user_id, nickname: row.nickname, avatar: row.avatar },
      likes: lhxLikes,
      comments: lhxComments.map((item) => ({ ...item, timeText: lhxAgoText(item.createdAt) })),
      liked: lhxSelf ? lhxLikes.some((item) => item.userId === lhxSelf.id) : false,
    };
  });

  return lhxOk(res, { total: lhxTotal, page: lhxPage, size: lhxSize, list: lhxList });
});

router.get('/moments/:id', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxSelf = lhxCurrentUser(req);
  const lhxRow = lhxDb.prepare(`
    SELECT m.*, u.nickname, u.avatar
    FROM lhx_moments m JOIN lhx_users u ON u.id = m.user_id
    WHERE m.id = ?
  `).get(lhxId);
  if (!lhxRow) return lhxFail(res, 404, '朋友圈不存在');

  const lhxLikes = lhxDb.prepare(`
    SELECT l.user_id AS userId, u.nickname, u.avatar
    FROM lhx_moment_likes l JOIN lhx_users u ON u.id = l.user_id
    WHERE l.moment_id = ? ORDER BY l.id ASC
  `).all(lhxId);
  const lhxComments = lhxDb.prepare(`
    SELECT c.id, c.user_id AS userId, c.content, c.created_at AS createdAt, u.nickname, u.avatar
    FROM lhx_moment_comments c JOIN lhx_users u ON u.id = c.user_id
    WHERE c.moment_id = ? ORDER BY c.id ASC
  `).all(lhxId);

  return lhxOk(res, {
    id: lhxRow.id,
    content: lhxRow.content,
    images: lhxRow.images ? lhxRow.images.split(',') : [],
    location: lhxRow.location,
    createdAt: lhxRow.created_at,
    timeText: lhxAgoText(lhxRow.created_at),
    author: { id: lhxRow.user_id, nickname: lhxRow.nickname, avatar: lhxRow.avatar },
    likes: lhxLikes,
    comments: lhxComments.map((item) => ({ ...item, timeText: lhxAgoText(item.createdAt) })),
    liked: lhxSelf ? lhxLikes.some((item) => item.userId === lhxSelf.id) : false,
  });
});

router.post('/moments/:id/like', lhxAuthRequired, (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxMoment = lhxDb.prepare('SELECT id FROM lhx_moments WHERE id = ?').get(lhxId);
  if (!lhxMoment) return lhxFail(res, 404, '朋友圈不存在');

  const lhxExists = lhxDb.prepare(
    'SELECT id FROM lhx_moment_likes WHERE moment_id = ? AND user_id = ?'
  ).get(lhxId, req.lhxUser.id);

  if (lhxExists) {
    lhxDb.prepare('DELETE FROM lhx_moment_likes WHERE id = ?').run(lhxExists.id);
  } else {
    lhxDb.prepare('INSERT INTO lhx_moment_likes (moment_id, user_id, created_at) VALUES (?, ?, ?)')
      .run(lhxId, req.lhxUser.id, lhxNowText());
  }

  return lhxOk(res, {
    momentId: lhxId,
    liked: !lhxExists,
    likeCount: lhxCount('SELECT COUNT(*) FROM lhx_moment_likes WHERE moment_id = ?', lhxId),
  }, lhxExists ? '已取消点赞' : '已点赞');
});

router.get('/moments/:id/comments', (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxRows = lhxDb.prepare(`
    SELECT c.id, c.user_id AS userId, c.content, c.created_at AS createdAt, u.nickname, u.avatar
    FROM lhx_moment_comments c JOIN lhx_users u ON u.id = c.user_id
    WHERE c.moment_id = ? ORDER BY c.id ASC
  `).all(lhxId);
  return lhxOk(res, lhxRows.map((item) => ({ ...item, timeText: lhxAgoText(item.createdAt) })));
});

router.post('/moments/:id/comments', lhxAuthRequired, (req, res) => {
  const lhxId = lhxInt(req.params.id, 0, 0);
  const lhxContent = lhxStr(req.body.content, 200);
  if (lhxContent.length < 1) return lhxFail(res, 400, '评论内容不能为空');

  const lhxMoment = lhxDb.prepare('SELECT id FROM lhx_moments WHERE id = ?').get(lhxId);
  if (!lhxMoment) return lhxFail(res, 404, '朋友圈不存在');

  const lhxTime = lhxNowText();
  const lhxResult = lhxDb.prepare(
    'INSERT INTO lhx_moment_comments (moment_id, user_id, content, created_at) VALUES (?, ?, ?, ?)'
  ).run(lhxId, req.lhxUser.id, lhxContent, lhxTime);

  return lhxOk(res, {
    id: Number(lhxResult.lastInsertRowid),
    userId: req.lhxUser.id,
    nickname: req.lhxUser.nickname,
    avatar: req.lhxUser.avatar,
    content: lhxContent,
    createdAt: lhxTime,
    timeText: '刚刚',
  }, '评论成功');
});

// ==================== 全局搜索 ====================
router.get('/search', (req, res) => {
  const lhxKw = lhxStr(req.query.kw, 30);
  if (!lhxKw) return lhxOk(res, { kw: '', contacts: [], messages: [], articles: [] });
  const lhxLike = `%${lhxKw}%`;

  const lhxContacts = lhxDb.prepare(`
    SELECT c.*, v.id AS conversationId
    FROM lhx_contacts c
    LEFT JOIN lhx_conversations v ON v.contact_id = c.id AND v.owner_id = c.owner_id
    WHERE c.owner_id = ? AND c.kind IN ('person', 'group')
      AND (c.nickname LIKE ? OR c.remark LIKE ? OR c.wechat_id LIKE ?)
    ORDER BY c.starred DESC, c.letter ASC LIMIT 10
  `).all(LHX_OWNER_ID, lhxLike, lhxLike, lhxLike).map(lhxMapContact);

  const lhxMessages = lhxDb.prepare(`
    SELECT m.id, m.content, m.created_at AS createdAt, m.conversation_id AS conversationId,
           c.nickname, c.remark, c.avatar, c.kind
    FROM lhx_messages m
    JOIN lhx_conversations v ON v.id = m.conversation_id
    JOIN lhx_contacts c ON c.id = v.contact_id
    WHERE v.owner_id = ? AND m.content_type = 'text' AND m.content LIKE ?
    ORDER BY m.created_at DESC LIMIT 20
  `).all(LHX_OWNER_ID, lhxLike).map((row) => ({
    id: row.id,
    content: row.content,
    conversationId: row.conversationId,
    name: row.kind === 'group' ? row.nickname : (row.remark || row.nickname),
    avatar: row.avatar,
    timeText: lhxTimeText(row.createdAt),
  }));

  const lhxArticles = lhxDb.prepare(`
    SELECT a.id, a.title, a.summary, a.cover, a.created_at AS createdAt,
           c.name AS categoryName
    FROM lhx_articles a JOIN lhx_categories c ON c.id = a.category_id
    WHERE a.status = 1 AND (a.title LIKE ? OR a.summary LIKE ?)
    ORDER BY a.created_at DESC LIMIT 10
  `).all(lhxLike, lhxLike).map((row) => ({ ...row, timeText: lhxTimeText(row.createdAt) }));

  return lhxOk(res, { kw: lhxKw, contacts: lhxContacts, messages: lhxMessages, articles: lhxArticles });
});

// ==================== 客户端统计 ====================
router.get('/stats/wechat', (req, res) => {
  return lhxOk(res, {
    contacts: lhxCount("SELECT COUNT(*) FROM lhx_contacts WHERE owner_id = ? AND kind IN ('person','group')", LHX_OWNER_ID),
    groups: lhxCount("SELECT COUNT(*) FROM lhx_contacts WHERE owner_id = ? AND kind = 'group'", LHX_OWNER_ID),
    conversations: lhxCount('SELECT COUNT(*) FROM lhx_conversations WHERE owner_id = ?', LHX_OWNER_ID),
    messages: lhxCount(`
      SELECT COUNT(*) FROM lhx_messages m
      JOIN lhx_conversations v ON v.id = m.conversation_id WHERE v.owner_id = ?
    `, LHX_OWNER_ID),
    moments: lhxCount('SELECT COUNT(*) FROM lhx_moments'),
    unread: lhxDb.prepare('SELECT COALESCE(SUM(unread), 0) AS n FROM lhx_conversations WHERE owner_id = ?').get(LHX_OWNER_ID).n,
  });
});

module.exports = router;
