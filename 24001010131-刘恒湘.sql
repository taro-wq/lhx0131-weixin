-- ============================================================
-- 微信桌面客户端模仿与制作 数据库导出
-- 姓名：刘恒湘    学号：24001010131    时间：2026-12-03
-- 数据库：SQLite    共 11 张表
-- 使用方式：sqlite3 lhx-weixin.db < 24001010131-刘恒湘.sql
-- ============================================================

PRAGMA foreign_keys = ON;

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

BEGIN;

-- lhx_users：6 条
INSERT INTO lhx_users (id, username, password, nickname, email, avatar, role, status, created_at) VALUES (1, 'admin', '5a52347352b60fb3b3e39d298ac83564:2bd6b29805daa0fe51fadcc35de6cabcf3605a19e8b30050a5f5ae936d378b02844f4c41b4ace8fad93fb27579fb4503896812d905a119ee35da9c5090cfae35', '刘恒湘', 'liuhengxiang1021@qq.com', 'images/avatars/avatar-1.svg', 'admin', 1, '2026-11-17 09:20:00');
INSERT INTO lhx_users (id, username, password, nickname, email, avatar, role, status, created_at) VALUES (2, 'demo', '5a52347352b60fb3b3e39d298ac83564:2bd6b29805daa0fe51fadcc35de6cabcf3605a19e8b30050a5f5ae936d378b02844f4c41b4ace8fad93fb27579fb4503896812d905a119ee35da9c5090cfae35', '演示用户', 'demo@lhx-weixin.cn', 'images/avatars/avatar-2.svg', 'user', 1, '2026-11-19 14:10:00');
INSERT INTO lhx_users (id, username, password, nickname, email, avatar, role, status, created_at) VALUES (3, 'xiaolin', '5a52347352b60fb3b3e39d298ac83564:2bd6b29805daa0fe51fadcc35de6cabcf3605a19e8b30050a5f5ae936d378b02844f4c41b4ace8fad93fb27579fb4503896812d905a119ee35da9c5090cfae35', '小林同学', 'xiaolin@lhx-weixin.cn', 'images/avatars/avatar-3.svg', 'user', 1, '2026-11-21 10:05:00');
INSERT INTO lhx_users (id, username, password, nickname, email, avatar, role, status, created_at) VALUES (4, 'azhe', '5a52347352b60fb3b3e39d298ac83564:2bd6b29805daa0fe51fadcc35de6cabcf3605a19e8b30050a5f5ae936d378b02844f4c41b4ace8fad93fb27579fb4503896812d905a119ee35da9c5090cfae35', '阿哲', 'azhe@lhx-weixin.cn', 'images/avatars/avatar-4.svg', 'user', 1, '2026-11-25 16:40:00');
INSERT INTO lhx_users (id, username, password, nickname, email, avatar, role, status, created_at) VALUES (5, 'anran', '5a52347352b60fb3b3e39d298ac83564:2bd6b29805daa0fe51fadcc35de6cabcf3605a19e8b30050a5f5ae936d378b02844f4c41b4ace8fad93fb27579fb4503896812d905a119ee35da9c5090cfae35', '安然', 'anran@lhx-weixin.cn', 'images/avatars/avatar-5.svg', 'user', 1, '2026-11-27 11:30:00');
INSERT INTO lhx_users (id, username, password, nickname, email, avatar, role, status, created_at) VALUES (6, 'muzi', '5a52347352b60fb3b3e39d298ac83564:2bd6b29805daa0fe51fadcc35de6cabcf3605a19e8b30050a5f5ae936d378b02844f4c41b4ace8fad93fb27579fb4503896812d905a119ee35da9c5090cfae35', '木子', 'muzi@lhx-weixin.cn', 'images/avatars/avatar-3.svg', 'user', 1, '2026-12-03 08:55:00');

-- lhx_categories：4 条
INSERT INTO lhx_categories (id, name, slug, description, sort, created_at) VALUES (1, '更新日志', 'updates', '微信各端版本的发布与更新说明', 1, '2026-12-03 09:00:00');
INSERT INTO lhx_categories (id, name, slug, description, sort, created_at) VALUES (2, '产品动态', 'product', '微信产品能力与开放生态的最新进展', 2, '2026-12-03 09:00:00');
INSERT INTO lhx_categories (id, name, slug, description, sort, created_at) VALUES (3, '生态观察', 'ecosystem', '微信生态的行业趋势与产品观察', 3, '2026-12-03 09:00:00');
INSERT INTO lhx_categories (id, name, slug, description, sort, created_at) VALUES (4, '使用技巧', 'tips', '微信实用技巧、效率方法与安全指南', 4, '2026-12-03 09:00:00');

-- lhx_articles：20 条
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (1, '微信 4.2.1 for Windows 全新发布', '本次更新优化了聊天记录检索速度，新增截图快捷编辑入口，并修复了部分场景下消息提醒延迟的问题。', '<p>微信 4.2.1 for Windows 于 2026 年 11 月 24 日正式发布。本次版本以稳定性和日常效率为核心，重点优化了聊天记录的检索速度与截图处理流程。</p><h2>本次更新内容</h2><ul><li>聊天记录全局搜索速度提升约 40%，支持按图片、文件、链接分类过滤；</li><li>截图后可直接在浮窗中完成打码、标注与复制，无需再打开外部工具；</li><li>修复了部分设备在息屏后消息提醒延迟的问题；</li><li>优化了多显示器环境下窗口拖拽的显示异常。</li></ul><h2>升级方式</h2><p>已安装微信 Windows 版的用户可在「设置 - 关于微信 - 检查更新」中直接升级；新用户可前往下载页获取 64 位安装包。</p><blockquote>提示：升级前建议先在手机端完成一次聊天记录备份，避免因磁盘空间不足导致迁移中断。</blockquote>', 'images/covers/cover-1.svg', 1, '微信团队', 18622, 428, 1, '2026-11-24 10:00:00', '2026-11-24 10:00:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (2, '微信 4.2.1 for Mac 全新发布', 'Mac 版同步升级，适配 Apple 芯片与 Intel 双架构，重做了文件传输助手的拖拽体验。', '<p>微信 4.2.1 for Mac 与 Windows 版同日发布，继续采用通用二进制包，同时适配 Apple 芯片与 Intel 处理器。</p><h2>更新亮点</h2><ul><li>文件传输助手支持从访达直接拖拽文件夹，自动压缩后发送；</li><li>深色模式下聊天背景与气泡对比度重新调校；</li><li>视频号窗口支持画中画模式，可置顶播放；</li><li>修复了长时间挂起后重新唤醒时偶发的白屏问题。</li></ul><h2>兼容性说明</h2><p>本版本最低支持 macOS 12，建议升级至 macOS 14 及以上以获得完整功能体验。企业内网环境下如无法自动更新，可手动下载安装包覆盖安装。</p>', 'images/covers/cover-2.svg', 1, '微信团队', 13280, 316, 1, '2026-11-24 10:10:00', '2026-11-24 10:10:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (3, '微信输入法 4.0.1 for iOS / Android 发布', '新增「一键润色」与跨设备剪贴板同步，语音输入支持中英混说自动断句。', '<p>微信输入法 4.0.1 于 11 月 11 日发布。本次更新围绕「少打断、快表达」优化了输入链路，并加强了多设备之间的协同能力。</p><h2>新增能力</h2><ul><li>选中文本后可一键润色，支持正式、简洁、口语三种语气；</li><li>登录同一账号的设备之间可同步剪贴板内容，默认 24 小时自动清理；</li><li>语音输入支持中英文混合识别，并自动添加标点与分段；</li><li>候选词排序引入本地上下文模型，常用表达优先展示。</li></ul><h2>隐私说明</h2><p>剪贴板同步内容采用端到端加密，服务端不保留明文。用户可在「设置 - 隐私 - 剪贴板同步」中随时关闭并清空历史记录。</p>', 'images/covers/cover-3.svg', 1, '微信团队', 9640, 205, 1, '2026-11-11 15:30:00', '2026-11-11 15:30:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (4, '微信 4.2.0 版本更新说明', '聊天窗口支持多标签会话，群公告支持富文本编辑，朋友圈可设置三天内可见范围。', '<p>微信 4.2.0 是一次以会话效率为主题的版本更新，重点解决多任务场景下窗口切换频繁的问题。</p><h2>会话与群聊</h2><ul><li>聊天窗口支持多标签，最多同时打开 8 个会话；</li><li>群公告支持加粗、列表与链接等富文本格式；</li><li>群成员搜索支持按备注名与群昵称同时匹配。</li></ul><h2>朋友圈</h2><p>朋友圈可见范围新增「最近三天」选项，用户可在发布时单独设置；历史内容也可批量调整可见范围。</p><h2>已知问题</h2><p>部分用户反馈多标签会话在重启后顺序丢失，该问题已在 4.2.1 中修复。</p>', 'images/covers/cover-4.svg', 1, '微信团队', 21450, 512, 1, '2026-11-06 09:20:00', '2026-11-06 09:20:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (5, '微信 4.1.8 版本更新说明', '优化了小程序面板加载速度，新增聊天文件按类型筛选，修复若干已知问题。', '<p>微信 4.1.8 主要是一次问题修复版本，同时对小程序的启动链路做了优化。</p><h2>优化内容</h2><ul><li>小程序面板冷启动加载时间平均缩短 300ms；</li><li>聊天文件支持按文档、图片、视频、压缩包分类筛选；</li><li>修复了部分输入法在搜索框内候选词错位的问题。</li></ul><p>如在升级后遇到异常，可通过「设置 - 帮助与反馈 - 提交日志」向官方反馈。</p>', 'images/covers/cover-5.svg', 1, '微信团队', 7750, 143, 1, '2026-10-28 11:00:00', '2026-10-28 11:00:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (6, '微信「文件传输助手」网页版上线新能力', '无需登录客户端即可在浏览器与手机之间互传文件，单文件上限提升至 2GB。', '<p>微信文件传输助手网页版近期完成能力升级，用户可在浏览器中扫码登录后直接与手机互传文件，不再依赖桌面客户端。</p><h2>能力变化</h2><ul><li>单文件上限由 1GB 提升至 2GB；</li><li>支持多文件批量拖拽上传，自动生成传输列表；</li><li>传输记录保留 7 天，可在任意一端继续下载；</li><li>新增传输完成提醒，浏览器通知可自行开启。</li></ul><h2>适用场景</h2><p>在公共电脑或临时设备上，网页版可以避免安装客户端带来的账号残留风险；对于设计、视频等大文件场景，2GB 上限也基本覆盖日常需求。</p><p>需要注意的是，网页版仍需要手机端确认登录，且不支持文件夹直接传输，建议先压缩再发送。</p>', 'images/covers/cover-6.svg', 2, '产品观察组', 15830, 389, 1, '2026-11-27 14:20:00', '2026-11-27 14:20:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (7, '视频号小店升级：商品橱窗支持多场景分发', '商品橱窗可同时出现在短视频、直播与主页，商家可在后台统一管理分发策略。', '<p>视频号小店完成新一轮升级，商品橱窗从单一入口扩展为可在短视频、直播间和个人主页多场景分发。</p><h2>升级要点</h2><ul><li>商家可在后台为同一商品配置不同场景的展示文案与优惠；</li><li>短视频挂载商品支持按人群包定向展示；</li><li>直播间商品讲解卡支持自动轮播，减少主播操作成本；</li><li>新增商品维度的转化漏斗数据看板。</li></ul><h2>对商家的影响</h2><p>多场景分发意味着同一条内容可以承载更长的转化链路。建议商家先跑通单一场景的数据模型，再逐步扩展，避免预算分散。</p><blockquote>数据口径调整：升级后「商品曝光」统计包含主页橱窗，历史数据不做回溯，对比时需注意。</blockquote>', 'images/covers/cover-1.svg', 2, '微信生态团队', 11260, 274, 1, '2026-11-25 16:00:00', '2026-11-25 16:00:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (8, '微信支付「先享后付」服务开放申请', '面向生活服务与零售行业开放，商户可在小程序内接入按次扣款能力。', '<p>微信支付宣布「先享后付」服务面向生活服务、零售等行业开放申请，商户可在小程序与线下收银场景中接入。</p><h2>服务说明</h2><ul><li>用户先完成服务体验，再按约定周期自动扣款；</li><li>支持单次与周期性两类扣款模式；</li><li>商户需完成资质审核并签署协议后才能开通；</li><li>提供用户主动关闭与账单查询入口。</li></ul><h2>接入建议</h2><p>接入前应明确服务边界与退款规则，并在用户授权页面清晰展示扣款金额、周期与取消方式，避免产生投诉。</p>', 'images/covers/cover-2.svg', 2, '微信支付团队', 8930, 168, 1, '2026-11-21 10:40:00', '2026-11-21 10:40:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (9, '小程序「云开发」新增 AI 能力套件', '提供文本生成、图像理解与向量检索三类能力，支持在小程序端直接调用云函数。', '<p>小程序云开发新增 AI 能力套件，开发者在云函数中即可完成模型调用，无需自行搭建鉴权与转发服务。</p><h2>三项核心能力</h2><ul><li>文本生成：用于摘要、改写、客服话术等场景；</li><li>图像理解：支持商品图识别与内容审核；</li><li>向量检索：结合云数据库实现语义搜索。</li></ul><h2>计费与限额</h2><p>AI 能力按调用量计费，新开通的云开发环境每月提供一定额度的免费调用量。建议在测试环境先行压测，评估真实成本。</p><p>安全方面，密钥由云开发托管，不会下发到小程序前端，这一点比自建代理更省心。</p>', 'images/covers/cover-3.svg', 2, '微信开放平台', 14320, 356, 1, '2026-11-19 09:00:00', '2026-11-19 09:00:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (10, '公众号图文支持「合集」连续阅读', '作者可将多篇图文组织为合集，读者在文末直接进入下一篇，提升长内容阅读完成率。', '<p>公众号图文新增「合集」能力，作者可以在后台将同一主题的多篇图文组织成连续阅读的合集。</p><h2>使用方式</h2><ul><li>在图文编辑页选择「加入合集」，可新建或选择已有合集；</li><li>读者阅读完当前文章后，文末展示合集内的下一篇；</li><li>合集支持自定义封面与简介，并生成独立入口。</li></ul><h2>运营建议</h2><p>合集更适合系列教程、连载观察与专题报道。建议单篇保持独立完整，同时在开头说明本篇文章在合集内的位置。</p>', 'images/covers/cover-4.svg', 2, '公众号团队', 6480, 121, 1, '2026-11-14 11:30:00', '2026-11-14 11:30:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (11, '从工具到生态：微信十四年的产品演进', '回顾微信从即时通讯工具到数字生活基础设施的关键节点，拆解其产品克制与生态开放逻辑。', '<p>2011 年上线的微信，最初只是一个替代短信的即时通讯工具。十四年后，它已经覆盖社交、支付、内容、服务与硬件等多个层面。</p><h2>三个关键阶段</h2><ul><li>2011-2013：以消息与语音为核心，完成关系链的原始积累；</li><li>2014-2017：支付、公众号与小程序相继落地，从工具走向平台；</li><li>2018 至今：视频号、企业微信与开放平台补齐内容与产业侧能力。</li></ul><h2>克制与开放</h2><p>微信的产品哲学常被概括为「克制」：不轻易增加入口，不打断用户关系链。但克制并不等于封闭，小程序、公众号与开放平台构成了完整的开放体系。</p><p>对开发者而言，理解这种「入口稀缺 + 能力开放」的结构，比追逐单一功能更重要。</p><blockquote>生态的价值不在于功能数量，而在于让外部参与者能以较低成本创造价值。</blockquote>', 'images/covers/cover-5.svg', 3, '生态观察组', 20140, 604, 1, '2026-11-26 08:30:00', '2026-11-26 08:30:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (12, '小程序如何重塑线下服务业的数字化入口', '从点餐、排队到会员沉淀，小程序正在替代传统 App 与纸质流程，成为线下服务的第一触点。', '<p>在餐饮、零售、美业等线下场景中，小程序已经成为用户接触服务的第一个数字入口。</p><h2>典型链路</h2><p>扫码进入小程序 → 选择服务或商品 → 微信支付完成交易 → 引导加入会员或关注公众号 → 后续通过订阅消息触达。</p><h2>为什么是小程序</h2><ul><li>无需下载安装，扫码即用，决策成本低；</li><li>天然复用微信支付与账号体系，转化链路短；</li><li>可通过附近的小程序、搜一搜等入口获得自然流量。</li></ul><h2>落地难点</h2><p>真正的难点不在开发，而在门店执行：物料摆放、员工引导与后续会员运营，决定了小程序能否从「一次性工具」变成「长期资产」。</p>', 'images/covers/cover-6.svg', 3, '生态观察组', 8760, 158, 1, '2026-11-22 13:10:00', '2026-11-22 13:10:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (13, '视频号直播电商的信任机制观察', '熟人关系链、内容持续性与售后确定性，共同构成视频号电商的信任基础。', '<p>与货架电商不同，视频号直播电商的成交更多依赖「信任前置」，即用户在进入直播间之前就已经建立了对主播的判断。</p><h2>信任的三个来源</h2><ul><li>关系链：朋友点赞与推荐带来的社交背书；</li><li>内容持续性：稳定的选题与更新节奏积累专业形象；</li><li>售后确定性：退换货流程是否清晰、响应是否及时。</li></ul><h2>观察结论</h2><p>短期流量可以靠投流获得，但复购依赖的是稳定预期。对中小商家而言，先把售后与品控做扎实，再谈内容放量，顺序不应颠倒。</p>', 'images/covers/cover-1.svg', 3, '生态观察组', 7320, 137, 1, '2026-11-18 15:00:00', '2026-11-18 15:00:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (14, '微信生态里的「银发经济」新机会', '适老化改造降低了中老年用户的使用门槛，也让健康、文娱与本地服务出现新的产品空间。', '<p>随着适老化改造的推进，越来越多的中老年用户开始使用小程序完成挂号、缴费、购物与文娱消费。</p><h2>需求特征</h2><ul><li>操作路径要短，关键按钮要大且语义明确；</li><li>更信任熟人推荐与线下门店背书；</li><li>对价格敏感，但对确定性的服务愿意付费。</li></ul><h2>产品建议</h2><p>面向该人群的产品应减少层级，避免使用含糊图标；在支付与授权环节提供人工客服入口，比增加更多功能更有价值。</p>', 'images/covers/cover-2.svg', 3, '生态观察组', 5980, 112, 1, '2026-11-12 10:20:00', '2026-11-12 10:20:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (15, '企业微信与个人微信协同的边界', '客户联系能力持续增强，但企业资产与个人关系的边界仍需在产品设计阶段明确。', '<p>企业微信与个人微信的互通，让企业可以在合规前提下触达客户，但也带来了资产归属与员工流动的问题。</p><h2>三类典型问题</h2><ul><li>客户关系沉淀在企业侧还是员工个人侧；</li><li>离职继承流程是否顺畅、记录是否完整；</li><li>营销触达频率与用户打扰之间的平衡。</li></ul><h2>设计建议</h2><p>建议在制度层面先明确客户资产归属，再通过企业微信的会话存档与客户继承能力落地。产品设计上，应把「服务」放在「营销」之前。</p>', 'images/covers/cover-3.svg', 3, '生态观察组', 5340, 96, 1, '2026-11-08 09:40:00', '2026-11-08 09:40:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (16, '五个被忽略的微信存储清理技巧', '从聊天附件到小程序缓存，系统性地释放手机空间，避免误删重要记录。', '<p>微信占用空间偏大，往往不是聊天文字的问题，而是图片、视频与小程序缓存长期堆积。</p><h2>五个清理入口</h2><ul><li>设置 - 通用 - 存储空间：按聊天对象查看占用，优先清理大文件；</li><li>聊天中的「文件」入口：按类型筛选并批量删除过期文档；</li><li>小程序面板：清理不常用小程序的缓存数据；</li><li>朋友圈缓存：在存储空间中单独清理，不影响已发布内容；</li><li>视频号观看记录：关闭自动缓存可显著减少占用。</li></ul><h2>注意事项</h2><p>清理聊天文件前，建议先通过「聊天记录迁移与备份」保存重要内容。删除的文件无法从服务器恢复。</p><blockquote>小技巧：在存储空间页面按占用从大到小排序，通常前三个会话就能释放一半以上空间。</blockquote>', 'images/covers/cover-4.svg', 4, '效率指南', 17640, 472, 1, '2026-12-02 09:10:00', '2026-12-02 09:10:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (17, '微信聊天记录备份与迁移完全指南', '对比电脑备份、手机迁移与云端方案，给出换机场景下的可靠操作顺序。', '<p>换手机时最容易出问题的环节就是聊天记录迁移。不同方案适用于不同场景，操作顺序也有讲究。</p><h2>三种方案对比</h2><ul><li>电脑备份：容量大、可长期保存，适合重要资料的定期归档；</li><li>手机间迁移：速度快，适合换机时一次性转移；</li><li>云端迁移：依赖网络与会员容量，适合少量关键会话。</li></ul><h2>推荐顺序</h2><p>先在旧手机上完成一次电脑备份 → 使用手机迁移将记录转移到新机 → 在新机核对关键会话与文件 → 确认无误后再清理旧机数据。</p><p>迁移过程中请保持两台设备电量充足并连接同一稳定网络，避免中途锁屏导致中断。</p>', 'images/covers/cover-5.svg', 4, '效率指南', 12480, 298, 1, '2026-11-28 14:00:00', '2026-11-28 14:00:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (18, '如何用微信「收藏」搭建个人知识库', '利用标签、笔记与收藏笔记的组合，把碎片信息整理成可检索的结构化资料。', '<p>微信收藏不只是「稍后读」，配合标签与笔记，可以成为一个轻量的个人知识库。</p><h2>三步搭建</h2><ul><li>统一标签体系：按主题而非来源打标签，例如「前端 / CSS / 布局」；</li><li>收藏时补充一句话摘要，方便日后检索；</li><li>每周固定时间整理一次，把零散内容合并为收藏笔记。</li></ul><h2>检索技巧</h2><p>收藏页支持按类型与标签筛选，搜索时优先使用标签关键词而非原文片段，命中率更高。</p>', 'images/covers/cover-6.svg', 4, '效率指南', 9120, 189, 1, '2026-11-16 11:20:00', '2026-11-16 11:20:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (19, '微信隐私设置清单：这 8 项建议逐一检查', '从朋友圈可见范围到授权管理，按清单逐项确认，降低个人信息暴露风险。', '<p>微信的隐私设置分散在多个入口，建议按以下清单逐项检查，尤其是长期未更新的老账号。</p><h2>检查清单</h2><ul><li>朋友圈默认可见范围与历史内容范围；</li><li>「添加我的方式」是否全部开启；</li><li>授权管理中的第三方应用是否仍在使用；</li><li>登录设备管理，移除不常用设备；</li><li>个性化广告推荐开关；</li><li>位置信息授权范围；</li><li>群聊邀请确认；</li><li>支付安全中的免密额度与扣款顺序。</li></ul><h2>建议</h2><p>每季度检查一次登录设备与授权列表，发现陌生设备立即下线并修改密码。密码应避免与其他平台复用。</p>', 'images/covers/cover-1.svg', 4, '安全中心', 15360, 401, 1, '2026-11-10 16:40:00', '2026-11-10 16:40:00');
INSERT INTO lhx_articles (id, title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at) VALUES (20, '微信支付安全：识别三类常见诈骗话术', '冒充客服、虚假退款与刷单返利是高频套路，掌握识别要点可有效避免资金损失。', '<p>微信支付的安全能力在持续增强，但诈骗更多发生在「话术」层面，识别套路比技术防护更关键。</p><h2>三类高频话术</h2><ul><li>冒充客服：以账户异常、理赔退款为由索要验证码；</li><li>虚假退款：发送仿冒链接，诱导填写银行卡与密码；</li><li>刷单返利：先小额返现获取信任，再诱导大额转账。</li></ul><h2>识别要点</h2><p>官方客服不会主动索要验证码、密码或要求转账；退款会原路返回，不需要提供银行卡信息；任何「先垫付后返利」的兼职都存在高风险。</p><p>如已产生损失，请第一时间在微信内投诉并拨打 110，同时保留聊天记录与转账凭证。</p>', 'images/covers/cover-2.svg', 4, '安全中心', 10870, 233, 1, '2026-11-04 10:00:00', '2026-11-04 10:00:00');

-- lhx_comments：14 条
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (1, 1, 2, '截图直接打码这个功能太实用了，终于不用再开别的工具。', 1, '2026-11-24 11:20:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (2, 1, 3, '搜索速度确实快了不少，按文件类型筛选也很好用。', 1, '2026-11-24 13:05:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (3, 1, 4, '希望后续能支持自定义快捷键。', 1, '2026-11-25 09:15:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (4, 6, 5, '网页版传大文件很方便，临时电脑上不用装客户端了。', 1, '2026-11-27 15:40:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (5, 6, 2, '2GB 上限够用了，不过还是希望支持文件夹。', 1, '2026-11-27 18:22:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (6, 7, 3, '多场景分发对商家来说是个好消息，重点还是内容质量。', 1, '2026-11-25 17:10:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (7, 11, 4, '写得很清楚，三个阶段划分很有启发。', 1, '2026-11-26 10:30:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (8, 11, 5, '「入口稀缺 + 能力开放」这个总结到位。', 1, '2026-11-26 12:00:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (9, 16, 2, '按占用排序这招立竿见影，清了 6 个 G。', 1, '2026-12-02 10:20:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (10, 16, 6, '小程序缓存确实容易被忽略，感谢提醒。', 1, '2026-12-02 11:45:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (11, 17, 3, '换机前看到这篇，按顺序操作很顺利。', 1, '2026-11-28 16:30:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (12, 19, 4, '登录设备管理这一项很多人没注意，建议都检查一下。', 1, '2026-11-10 18:20:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (13, 19, 5, '已经按清单逐项确认过了，安心不少。', 1, '2026-11-11 09:05:00');
INSERT INTO lhx_comments (id, article_id, user_id, content, status, created_at) VALUES (14, 20, 6, '家里老人差点被骗，这类科普很有必要。', 1, '2026-11-04 14:10:00');

-- lhx_favorites：5 条
INSERT INTO lhx_favorites (id, user_id, article_id, created_at) VALUES (1, 2, 1, '2026-12-03 09:00:00');
INSERT INTO lhx_favorites (id, user_id, article_id, created_at) VALUES (2, 2, 6, '2026-12-03 09:00:00');
INSERT INTO lhx_favorites (id, user_id, article_id, created_at) VALUES (3, 2, 11, '2026-12-03 09:00:00');
INSERT INTO lhx_favorites (id, user_id, article_id, created_at) VALUES (4, 2, 16, '2026-12-03 09:00:00');
INSERT INTO lhx_favorites (id, user_id, article_id, created_at) VALUES (5, 2, 19, '2026-12-03 09:00:00');

-- lhx_contacts：22 条
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (1, 2, 'gumimi_1024', '咕咪（围巾）', '咕咪', 'images/avatars/avatar-6.svg', 'person', 0, '上海 浦东', '今天也要好好吃饭。', '138 0013 8000', 'gumimi@lhx-weixin.cn', '同学,摄影', 'G', 1, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (2, 2, 'ddoo_group', '大东软互助交流群', NULL, 'images/avatars/group-1.svg', 'group', 328, NULL, NULL, NULL, NULL, '学习,互助', 'D', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (3, 2, 'official_account', '公众号', NULL, 'images/avatars/official.svg', 'official', 0, NULL, NULL, NULL, NULL, NULL, 'G', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (4, 2, 'neusoft_class_group', '东软代课群', NULL, 'images/avatars/group-2.svg', 'group', 96, NULL, NULL, NULL, NULL, '课程', 'D', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (5, 2, 'cs24001_group', '计算机24001聊天群', NULL, 'images/avatars/group-3.svg', 'group', 42, NULL, NULL, NULL, NULL, '班级', 'J', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (6, 2, 'service_account', '服务号', NULL, 'images/avatars/official-2.svg', 'official', 0, NULL, NULL, NULL, NULL, NULL, 'F', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (7, 2, 'wxpay', '微信支付', NULL, 'images/avatars/pay.svg', 'official', 0, NULL, NULL, NULL, NULL, NULL, 'W', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (8, 2, 'filehelper', '文件传输助手', NULL, 'images/avatars/helper.svg', 'helper', 0, NULL, NULL, NULL, NULL, NULL, 'W', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (9, 2, 'baobao_1111', '宝～', '宝～', 'images/avatars/avatar-7.svg', 'person', 0, '辽宁 大连', '慢慢来，比较快。', '139 0013 9000', 'bao@lhx-weixin.cn', '好友', 'B', 1, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (10, 2, 'product_helper', '产品小助手', NULL, 'images/avatars/avatar-8.svg', 'person', 0, '广东 深圳', '有问题随时找我。', NULL, 'helper@lhx-weixin.cn', '工作', 'C', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (11, 2, 'zhangming_92', '张明', NULL, 'images/avatars/avatar-9.svg', 'person', 0, '辽宁 沈阳', '代码写得少，bug 就少。', '137 0013 7000', 'zhangming@lhx-weixin.cn', '同学', 'Z', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (12, 2, 'lisiyuan_l', '李思远', NULL, 'images/avatars/avatar-10.svg', 'person', 0, '吉林 长春', '今天也要早睡。', NULL, 'lisiyuan@lhx-weixin.cn', '同学', 'L', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (13, 2, 'wangxiaoyu_w', '王小雨', NULL, 'images/avatars/avatar-11.svg', 'person', 0, '山东 青岛', '认真生活，认真写代码。', NULL, 'wangxiaoyu@lhx-weixin.cn', '同学,项目', 'W', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (14, 2, 'chengong_dev', '陈工', '陈工', 'images/avatars/avatar-12.svg', 'person', 0, '北京 海淀', '先把接口文档写清楚。', '136 0013 6000', 'chengong@lhx-weixin.cn', '项目,前端', 'C', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (15, 2, 'mama_family', '妈妈', '妈妈', 'images/avatars/avatar-13.svg', 'person', 0, '辽宁 大连', '好好吃饭，早点睡觉。', '135 0013 5000', NULL, '家人', 'M', 1, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (16, 2, 'teacher_wang', '王老师', '王老师', 'images/avatars/avatar-1.svg', 'person', 0, '辽宁 大连', '认真做事，踏实做人。', NULL, 'wang@lhx-weixin.cn', '老师', 'W', 1, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (17, 2, 'li_student', '李同学', '李同学', 'images/avatars/avatar-2.svg', 'person', 0, '辽宁 沈阳', '图书馆常驻选手。', NULL, NULL, '同学', 'L', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (18, 2, 'zhou_pm', '周产品', '周产品', 'images/avatars/avatar-3.svg', 'person', 0, '北京 朝阳', '需求先对齐，再动手。', '133 0013 3000', 'zhou@lhx-weixin.cn', '工作,产品', 'Z', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (19, 2, 'cousin_ge', '表哥', '表哥', 'images/avatars/avatar-4.svg', 'person', 0, '山东 济南', '常回家看看。', '132 0013 2000', NULL, '家人', 'B', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (20, 2, 'courier_dl', '快递小哥', '快递小哥', 'images/avatars/avatar-5.svg', 'person', 0, '辽宁 大连', '您的快递正在派送中。', '131 0013 1000', NULL, NULL, 'K', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (21, 2, 'photo_club', '摄影交流群', NULL, 'images/avatars/group-2.svg', 'group', 128, NULL, NULL, NULL, NULL, '摄影', 'S', 0, '2026-11-01 10:00:00');
INSERT INTO lhx_contacts (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at) VALUES (22, 2, 'reading_club', '读书会群', NULL, 'images/avatars/group-3.svg', 'group', 56, NULL, NULL, NULL, NULL, '读书', 'D', 0, '2026-11-01 10:00:00');

-- lhx_conversations：17 条
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (1, 2, 1, '我现在腰开始疼了', '2026-12-03 14:28:00', 0, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (2, 2, 2, '李思远：好的老师', '2026-12-03 14:14:00', 0, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (3, 2, 3, '[2条] 微信 4.2.1 for Windows 全新发布', '2026-12-03 14:03:00', 1, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (4, 2, 4, '王小雨：那我负责接口和数据库。', '2026-12-03 12:38:00', 1, 0, 1, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (5, 2, 5, '李思远：我差 0.5 分，下午去问下辅导员。', '2026-12-03 12:30:00', 0, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (6, 2, 6, '中国移动：您本月流量已使用 80%', '2026-12-03 11:28:00', 0, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (7, 2, 7, '已支付 ¥10.80', '2026-12-03 11:28:00', 0, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (8, 2, 8, '[聊天记录]', '2026-12-03 10:14:00', 0, 1, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (9, 2, 9, '晚安啦', '2026-12-02 21:34:00', 0, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (10, 2, 10, '好的，谢谢', '2026-12-03 09:45:00', 0, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (11, 2, 16, '王老师：第三章的案例分析再补两个', '2026-12-03 09:20:00', 1, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (12, 2, 17, '李同学：可以，三点左右', '2026-12-03 10:30:00', 2, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (13, 2, 18, '我：收到，我下午看', '2026-12-03 11:08:00', 0, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (14, 2, 19, '我：回，周六上午到', '2026-12-03 12:20:00', 1, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (15, 2, 20, '快递小哥：您的快递已放至菜鸟驿站', '2026-12-03 13:02:00', 0, 0, 0, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (16, 2, 21, '阿哲：下次一起去拍', '2026-12-03 13:45:00', 5, 0, 1, '2026-11-01 10:00:00');
INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at) VALUES (17, 2, 22, '小林：周六晚八点线上讨论', '2026-12-03 14:07:00', 0, 0, 0, '2026-11-01 10:00:00');

-- lhx_messages：58 条
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (1, 1, 'other', NULL, NULL, 'text', '在吗？刚看到你发的朋友圈，那张后山的照片拍得真好看', NULL, '2026-12-03 13:58:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (2, 1, 'me', NULL, NULL, 'text', '哈哈谢谢，下午光线刚好', NULL, '2026-12-03 14:01:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (3, 1, 'other', NULL, NULL, 'text', '下次去记得叫上我，我最近也想出去走走', NULL, '2026-12-03 14:03:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (4, 1, 'me', NULL, NULL, 'image', 'images/moments/m-1.svg', '{"w":4,"h":3}', '2026-12-03 14:05:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (5, 1, 'other', NULL, NULL, 'text', '这个角度的色彩绝了', NULL, '2026-12-03 14:06:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (6, 1, 'other', NULL, NULL, 'image', 'images/moments/m-2.svg', '{"w":4,"h":3}', '2026-12-03 14:12:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (7, 1, 'me', NULL, NULL, 'text', '你这张是在星海拍的吧', NULL, '2026-12-03 14:15:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (8, 1, 'other', NULL, NULL, 'text', '对，傍晚六点多，人特别少', NULL, '2026-12-03 14:16:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (9, 1, 'me', NULL, NULL, 'sticker', 'images/moments/sticker-1.svg', '{"w":1,"h":1}', '2026-12-03 14:20:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (10, 1, 'me', NULL, NULL, 'text', '我现在腰开始疼了', NULL, '2026-12-03 14:28:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (11, 2, 'other', '辅导员-李老师', 'images/avatars/avatar-12.svg', 'text', '各位同学，本周五前把课程设计初稿交到学习通，注意格式统一。', NULL, '2026-12-03 13:36:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (12, 2, 'other', '陈工', 'images/avatars/avatar-12.svg', 'text', '收到', NULL, '2026-12-03 13:38:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (13, 2, 'other', '王小雨', 'images/avatars/avatar-11.svg', 'text', '请问初稿需要包含数据库设计吗？', NULL, '2026-12-03 13:52:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (14, 2, 'other', '辅导员-李老师', 'images/avatars/avatar-12.svg', 'text', '需要，E-R 图和建表语句一并放进去。', NULL, '2026-12-03 13:55:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (15, 2, 'other', '李思远', 'images/avatars/avatar-10.svg', 'text', '好的老师', NULL, '2026-12-03 14:14:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (16, 3, 'other', NULL, NULL, 'text', '你关注的公众号更新了 2 篇文章', NULL, '2026-12-03 14:00:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (17, 3, 'other', NULL, NULL, 'link', '微信 4.2.1 for Windows 全新发布', '{"articleId":1,"title":"微信 4.2.1 for Windows 全新发布","summary":"本次更新优化了聊天记录检索速度，新增截图快捷编辑入口。","cover":"images/covers/cover-1.svg"}', '2026-12-03 14:03:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (18, 3, 'other', NULL, NULL, 'link', '五个被忽略的微信存储清理技巧', '{"articleId":16,"title":"五个被忽略的微信存储清理技巧","summary":"从聊天附件到小程序缓存，系统性地释放手机空间。","cover":"images/covers/cover-4.svg"}', '2026-12-03 14:03:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (19, 4, 'other', '班长 umko', 'images/avatars/avatar-8.svg', 'text', '期末大作业的分组名单我发群里了，大家看一下有没有遗漏。', NULL, '2026-12-03 12:20:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (20, 4, 'other', '陈工', 'images/avatars/avatar-12.svg', 'text', '我们组三个人，选题是校园二手交易小程序。', NULL, '2026-12-03 12:26:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (21, 4, 'me', NULL, NULL, 'text', '可以，我做前端。', NULL, '2026-12-03 12:30:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (22, 4, 'other', '王小雨', 'images/avatars/avatar-11.svg', 'text', '那我负责接口和数据库。', NULL, '2026-12-03 12:38:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (23, 5, 'other', '葛聪慧', 'images/avatars/avatar-6.svg', 'text', '素质学分没够的同学记得去补，截止到这周五。', NULL, '2026-12-03 10:28:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (24, 5, 'other', '张明', 'images/avatars/avatar-9.svg', 'text', '收到，感谢提醒', NULL, '2026-12-03 10:31:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (25, 5, 'other', '李思远', 'images/avatars/avatar-10.svg', 'text', '我差 0.5 分，下午去问下辅导员。', NULL, '2026-12-03 12:30:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (26, 6, 'other', NULL, NULL, 'text', '美团钱包：您有一笔支付成功提醒，金额 ¥23.50。', NULL, '2026-12-03 11:20:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (27, 6, 'other', NULL, NULL, 'text', '中国移动：您本月流量已使用 80%，剩余 4.2GB。', NULL, '2026-12-03 11:28:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (28, 7, 'other', NULL, NULL, 'text', '微信支付凭证', NULL, '2026-12-03 11:28:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (29, 7, 'other', NULL, NULL, 'text', '已支付 ¥10.80', NULL, '2026-12-03 11:28:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (30, 7, 'other', NULL, NULL, 'text', '收款方：瑞幸咖啡（大连软件园店）', NULL, '2026-12-03 11:28:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (31, 8, 'me', NULL, NULL, 'file', '高级网页设计I-项目指导书.pdf', '{"name":"高级网页设计I-项目指导书.pdf","size":"2.4 MB"}', '2026-12-03 10:02:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (32, 8, 'me', NULL, NULL, 'file', '微信客户端-参考截图.png', '{"name":"微信客户端-参考截图.png","size":"1.1 MB"}', '2026-12-03 10:05:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (33, 8, 'me', NULL, NULL, 'image', 'images/moments/m-4.svg', '{"w":4,"h":3}', '2026-12-03 10:08:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (34, 8, 'me', NULL, NULL, 'text', '聊天记录已备份到本机', NULL, '2026-12-03 10:14:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (35, 9, 'other', NULL, NULL, 'text', '今天降温了，记得加衣服', NULL, '2026-12-02 21:10:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (36, 9, 'me', NULL, NULL, 'text', '知道啦，你也是', NULL, '2026-12-02 21:12:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (37, 9, 'other', NULL, NULL, 'text', '晚安，早点睡', NULL, '2026-12-02 21:30:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (38, 9, 'other', NULL, NULL, 'text', '晚安啦', NULL, '2026-12-02 21:34:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (39, 10, 'other', NULL, NULL, 'text', '你好，我是产品小助手，可以帮你快速了解微信桌面端的新功能。', NULL, '2026-12-03 09:40:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (40, 10, 'other', NULL, NULL, 'text', '试试问我：怎么把聊天记录迁移到新电脑？', NULL, '2026-12-03 09:41:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (41, 10, 'me', NULL, NULL, 'text', '好的，谢谢', NULL, '2026-12-03 09:45:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (42, 11, 'other', NULL, NULL, 'text', '论文初稿我看过了，整体不错', NULL, '2026-12-03 09:12:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (43, 11, 'me', NULL, NULL, 'text', '谢谢老师，还有哪些地方要改？', NULL, '2026-12-03 09:18:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (44, 11, 'other', NULL, NULL, 'text', '第三章的案例分析再补两个', NULL, '2026-12-03 09:20:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (45, 12, 'other', NULL, NULL, 'text', '下午图书馆三楼见？', NULL, '2026-12-03 10:26:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (46, 12, 'me', NULL, NULL, 'text', '可以，三点左右', NULL, '2026-12-03 10:30:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (47, 13, 'other', NULL, NULL, 'text', '新版原型我发你邮箱了', NULL, '2026-12-03 11:05:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (48, 13, 'me', NULL, NULL, 'text', '收到，我下午看', NULL, '2026-12-03 11:08:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (49, 14, 'other', NULL, NULL, 'text', '周末回家吃饭不？', NULL, '2026-12-03 12:18:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (50, 14, 'me', NULL, NULL, 'text', '回，周六上午到', NULL, '2026-12-03 12:20:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (51, 15, 'other', NULL, NULL, 'text', '您的快递已放至菜鸟驿站，取件码 8-2-3021', NULL, '2026-12-03 13:02:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (52, 16, 'other', '阿哲', 'images/avatars/avatar-9.svg', 'image', 'images/moments/m-2.svg', '{"w":4,"h":3}', '2026-12-03 13:40:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (53, 16, 'other', '咕咪', 'images/avatars/avatar-6.svg', 'text', '用的什么镜头？', NULL, '2026-12-03 13:41:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (54, 16, 'other', '阿哲', 'images/avatars/avatar-9.svg', 'text', '24-70，光圈 8', NULL, '2026-12-03 13:42:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (55, 16, 'me', NULL, NULL, 'text', '构图真舒服', NULL, '2026-12-03 13:44:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (56, 16, 'other', '阿哲', 'images/avatars/avatar-9.svg', 'text', '下次一起去拍', NULL, '2026-12-03 13:45:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (57, 17, 'other', '木子', 'images/avatars/avatar-5.svg', 'text', '本周共读《人类简史》第三章', NULL, '2026-12-03 14:06:00');
INSERT INTO lhx_messages (id, conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at) VALUES (58, 17, 'other', '小林', 'images/avatars/avatar-3.svg', 'text', '周六晚八点线上讨论', NULL, '2026-12-03 14:07:00');

-- lhx_moments：6 条
INSERT INTO lhx_moments (id, user_id, content, images, location, created_at) VALUES (1, 3, '期末周的第一杯咖啡，续命成功。', 'images/moments/m-3.svg', '大连 · 东软信息学院', '2026-12-03 09:12:00');
INSERT INTO lhx_moments (id, user_id, content, images, location, created_at) VALUES (2, 2, '后山的秋天，随手一拍都是壁纸。', 'images/moments/m-1.svg,images/moments/m-2.svg,images/moments/m-4.svg', '大连 · 软件园', '2026-12-02 17:40:00');
INSERT INTO lhx_moments (id, user_id, content, images, location, created_at) VALUES (3, 4, '跑完五公里，风有点凉，但很爽。', NULL, '大连 · 星海广场', '2026-12-02 07:20:00');
INSERT INTO lhx_moments (id, user_id, content, images, location, created_at) VALUES (4, 5, '第一次做巴斯克，卖相还过得去吧？', 'images/moments/m-5.svg', '家里', '2026-11-28 20:05:00');
INSERT INTO lhx_moments (id, user_id, content, images, location, created_at) VALUES (5, 6, '把收藏夹按主题重新整理了一遍，世界清静了。', 'images/moments/m-6.svg', NULL, '2026-11-27 22:10:00');
INSERT INTO lhx_moments (id, user_id, content, images, location, created_at) VALUES (6, 2, '用原生 JS 把聊天窗口写完了，明天继续接口联调。', NULL, '图书馆三楼', '2026-11-26 23:18:00');

-- lhx_moment_likes：10 条
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (1, 1, 2, '2026-12-03 10:00:00');
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (2, 1, 4, '2026-12-03 10:00:00');
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (3, 2, 3, '2026-12-03 10:00:00');
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (4, 2, 5, '2026-12-03 10:00:00');
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (5, 2, 6, '2026-12-03 10:00:00');
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (6, 3, 2, '2026-12-03 10:00:00');
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (7, 4, 2, '2026-12-03 10:00:00');
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (8, 4, 3, '2026-12-03 10:00:00');
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (9, 5, 2, '2026-12-03 10:00:00');
INSERT INTO lhx_moment_likes (id, moment_id, user_id, created_at) VALUES (10, 6, 3, '2026-12-03 10:00:00');

-- lhx_moment_comments：9 条
INSERT INTO lhx_moment_comments (id, moment_id, user_id, content, created_at) VALUES (1, 1, 2, '同款续命，今天第三杯了', '2026-12-03 09:30:00');
INSERT INTO lhx_moment_comments (id, moment_id, user_id, content, created_at) VALUES (2, 1, 4, '带一杯到实验室呗', '2026-12-03 09:41:00');
INSERT INTO lhx_moment_comments (id, moment_id, user_id, content, created_at) VALUES (3, 2, 3, '第三张构图好看', '2026-12-02 18:02:00');
INSERT INTO lhx_moment_comments (id, moment_id, user_id, content, created_at) VALUES (4, 2, 5, '这是后山哪条路？', '2026-12-02 18:25:00');
INSERT INTO lhx_moment_comments (id, moment_id, user_id, content, created_at) VALUES (5, 3, 2, '自律的人最可怕', '2026-12-02 08:10:00');
INSERT INTO lhx_moment_comments (id, moment_id, user_id, content, created_at) VALUES (6, 4, 2, '看着就很香', '2026-11-28 20:30:00');
INSERT INTO lhx_moment_comments (id, moment_id, user_id, content, created_at) VALUES (7, 4, 6, '求配方', '2026-11-28 21:05:00');
INSERT INTO lhx_moment_comments (id, moment_id, user_id, content, created_at) VALUES (8, 5, 2, '整理完记得分享模板', '2026-11-27 22:40:00');
INSERT INTO lhx_moment_comments (id, moment_id, user_id, content, created_at) VALUES (9, 6, 3, '大佬带带我', '2026-11-26 23:30:00');

COMMIT;
