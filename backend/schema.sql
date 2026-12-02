-- ============================================================
-- 微信桌面客户端模仿 数据库建表脚本
-- 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
-- 数据库：SQLite（backend/db/lhx-weixin.db）
-- 共 11 张表：用户 / 分类 / 公众号文章 / 文章评论 / 文章收藏
--            联系人 / 会话 / 消息 / 朋友圈 / 朋友圈点赞 / 朋友圈评论
-- 执行顺序：按文件内顺序执行即可重建全部表结构
-- ============================================================

PRAGMA foreign_keys = ON;

-- 1. 用户表：前台注册用户与后台管理员共用
CREATE TABLE IF NOT EXISTS lhx_users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  username    TEXT    NOT NULL UNIQUE,              -- 登录名，3-16 位字母/数字/下划线
  password    TEXT    NOT NULL,                     -- scrypt 加盐哈希，格式 salt:hash
  nickname    TEXT    NOT NULL,                     -- 昵称
  email       TEXT,                                 -- 邮箱
  avatar      TEXT    NOT NULL DEFAULT 'images/avatars/avatar-1.svg',
  role        TEXT    NOT NULL DEFAULT 'user',      -- user | admin
  status      INTEGER NOT NULL DEFAULT 1,           -- 1 正常 0 禁用
  created_at  TEXT    NOT NULL
);

-- 2. 分类表：资讯栏目
CREATE TABLE IF NOT EXISTS lhx_categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL UNIQUE,              -- 分类名称
  slug        TEXT    NOT NULL UNIQUE,              -- 英文标识，用于前端筛选
  description TEXT,
  sort        INTEGER NOT NULL DEFAULT 0,           -- 排序值，越小越靠前
  created_at  TEXT    NOT NULL
);

-- 3. 资讯文章表：前台列表页 / 详情页主数据
CREATE TABLE IF NOT EXISTS lhx_articles (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT    NOT NULL,
  summary     TEXT    NOT NULL,                     -- 列表摘要
  content     TEXT    NOT NULL,                     -- 详情正文（HTML 片段）
  cover       TEXT    NOT NULL DEFAULT 'images/covers/cover-1.svg',
  category_id INTEGER NOT NULL REFERENCES lhx_categories(id),
  author      TEXT    NOT NULL DEFAULT '微信团队',
  views       INTEGER NOT NULL DEFAULT 0,
  likes       INTEGER NOT NULL DEFAULT 0,
  status      INTEGER NOT NULL DEFAULT 1,           -- 1 已发布 0 草稿
  created_at  TEXT    NOT NULL,
  updated_at  TEXT    NOT NULL
);

-- 4. 评论表：详情页评论
CREATE TABLE IF NOT EXISTS lhx_comments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id  INTEGER NOT NULL REFERENCES lhx_articles(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES lhx_users(id) ON DELETE CASCADE,
  content     TEXT    NOT NULL,
  status      INTEGER NOT NULL DEFAULT 1,           -- 1 显示 0 隐藏
  created_at  TEXT    NOT NULL
);

-- 5. 收藏表：用户收藏资讯（用户 + 文章唯一）
CREATE TABLE IF NOT EXISTS lhx_favorites (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES lhx_users(id) ON DELETE CASCADE,
  article_id  INTEGER NOT NULL REFERENCES lhx_articles(id) ON DELETE CASCADE,
  created_at  TEXT    NOT NULL,
  UNIQUE (user_id, article_id)
);

-- 6. 联系人表：通讯录中的好友、群聊与系统服务号
CREATE TABLE IF NOT EXISTS lhx_contacts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id     INTEGER NOT NULL REFERENCES lhx_users(id) ON DELETE CASCADE, -- 归属用户
  wechat_id    TEXT    NOT NULL,                    -- 微信号
  nickname     TEXT    NOT NULL,                    -- 昵称
  remark       TEXT,                                -- 备注名（优先展示）
  avatar       TEXT    NOT NULL,
  kind         TEXT    NOT NULL DEFAULT 'person',   -- person | group | official | helper
  member_count INTEGER NOT NULL DEFAULT 0,          -- 群成员数
  region       TEXT,                                -- 地区
  signature    TEXT,                                -- 个性签名
  phone        TEXT,
  email        TEXT,
  tags         TEXT,                                -- 标签，逗号分隔
  letter       TEXT    NOT NULL DEFAULT '#',        -- 拼音首字母，用于通讯录分组
  starred      INTEGER NOT NULL DEFAULT 0,          -- 1 星标朋友
  created_at   TEXT    NOT NULL
);

-- 7. 会话表：聊天列表中的每个会话
CREATE TABLE IF NOT EXISTS lhx_conversations (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id     INTEGER NOT NULL REFERENCES lhx_users(id) ON DELETE CASCADE,
  contact_id   INTEGER NOT NULL REFERENCES lhx_contacts(id) ON DELETE CASCADE,
  last_message TEXT,                                -- 列表最后一条消息摘要
  last_time    TEXT,                                -- 列表时间
  unread       INTEGER NOT NULL DEFAULT 0,          -- 未读数
  pinned       INTEGER NOT NULL DEFAULT 0,          -- 1 置顶
  muted        INTEGER NOT NULL DEFAULT 0,          -- 1 消息免打扰
  created_at   TEXT    NOT NULL,
  UNIQUE (owner_id, contact_id)
);

-- 8. 消息表：聊天窗口内的消息
CREATE TABLE IF NOT EXISTS lhx_messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES lhx_conversations(id) ON DELETE CASCADE,
  sender          TEXT    NOT NULL DEFAULT 'other', -- me | other | system
  sender_name     TEXT,                             -- 群聊中对方昵称
  sender_avatar   TEXT,                             -- 群聊中对方头像
  content_type    TEXT    NOT NULL DEFAULT 'text',  -- text | image | sticker | file | voice | link | system
  content         TEXT    NOT NULL,
  extra           TEXT,                             -- 附加信息 JSON（文件名、大小、时长、文章卡片等）
  created_at      TEXT    NOT NULL
);

-- 9. 朋友圈表
CREATE TABLE IF NOT EXISTS lhx_moments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES lhx_users(id) ON DELETE CASCADE,
  content    TEXT    NOT NULL,
  images     TEXT,                                  -- 图片路径，逗号分隔
  location   TEXT,
  created_at TEXT    NOT NULL
);

-- 10. 朋友圈点赞表（同一用户对同一条只能点赞一次）
CREATE TABLE IF NOT EXISTS lhx_moment_likes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  moment_id  INTEGER NOT NULL REFERENCES lhx_moments(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES lhx_users(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  UNIQUE (moment_id, user_id)
);

-- 11. 朋友圈评论表
CREATE TABLE IF NOT EXISTS lhx_moment_comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  moment_id  INTEGER NOT NULL REFERENCES lhx_moments(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES lhx_users(id) ON DELETE CASCADE,
  content    TEXT    NOT NULL,
  created_at TEXT    NOT NULL
);

-- 索引：提升列表、详情、搜索、后台统计查询效率
CREATE INDEX IF NOT EXISTS idx_lhx_articles_category ON lhx_articles (category_id);
CREATE INDEX IF NOT EXISTS idx_lhx_articles_created  ON lhx_articles (created_at);
CREATE INDEX IF NOT EXISTS idx_lhx_articles_status   ON lhx_articles (status);
CREATE INDEX IF NOT EXISTS idx_lhx_comments_article  ON lhx_comments (article_id);
CREATE INDEX IF NOT EXISTS idx_lhx_favorites_user    ON lhx_favorites (user_id);
CREATE INDEX IF NOT EXISTS idx_lhx_contacts_owner    ON lhx_contacts (owner_id, letter);
CREATE INDEX IF NOT EXISTS idx_lhx_conv_owner        ON lhx_conversations (owner_id, last_time);
CREATE INDEX IF NOT EXISTS idx_lhx_msg_conv          ON lhx_messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_lhx_moments_created   ON lhx_moments (created_at);
CREATE INDEX IF NOT EXISTS idx_lhx_mlikes_moment     ON lhx_moment_likes (moment_id);
CREATE INDEX IF NOT EXISTS idx_lhx_mcomments_moment  ON lhx_moment_comments (moment_id);
