/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-12-03
 * 文件：backend/seed.js
 * 说明：初始化数据库并写入测试数据
 *       （4 个分类、6 个用户、20 篇公众号文章、15 个联系人、10 个会话、
 *         41 条聊天消息、6 条朋友圈及其点赞与评论）
 * 用法：node backend/seed.js [--force]
 */
const { lhxDb, lhxInitSchema } = require('./db');
const { lhxHashPassword } = require('./utils/auth');

const lhxNow = '2026-12-03 09:00:00';
const lhxForce = process.argv.includes('--force');

lhxInitSchema();

const lhxArticleCount = lhxDb.prepare('SELECT COUNT(*) AS total FROM lhx_articles').get().total;
if (lhxArticleCount > 0 && !lhxForce) {
  console.log(`数据库中已有 ${lhxArticleCount} 篇文章，如需重建请执行：npm run reset`);
  process.exit(0);
}

// ---------- 清空旧数据（按外键依赖顺序） ----------
lhxDb.exec(`
  DELETE FROM lhx_moment_comments;
  DELETE FROM lhx_moment_likes;
  DELETE FROM lhx_moments;
  DELETE FROM lhx_messages;
  DELETE FROM lhx_conversations;
  DELETE FROM lhx_contacts;
  DELETE FROM lhx_favorites;
  DELETE FROM lhx_comments;
  DELETE FROM lhx_articles;
  DELETE FROM lhx_categories;
  DELETE FROM lhx_users;
  DELETE FROM sqlite_sequence WHERE name IN (
    'lhx_moment_comments','lhx_moment_likes','lhx_moments','lhx_messages',
    'lhx_conversations','lhx_contacts','lhx_favorites','lhx_comments',
    'lhx_articles','lhx_categories','lhx_users'
  );
`);

// ---------- 1. 分类 ----------
const lhxCategories = [
  { name: '更新日志', slug: 'updates', description: '微信各端版本的发布与更新说明', sort: 1 },
  { name: '产品动态', slug: 'product', description: '微信产品能力与开放生态的最新进展', sort: 2 },
  { name: '生态观察', slug: 'ecosystem', description: '微信生态的行业趋势与产品观察', sort: 3 },
  { name: '使用技巧', slug: 'tips', description: '微信实用技巧、效率方法与安全指南', sort: 4 },
];

const lhxInsertCategory = lhxDb.prepare(
  'INSERT INTO lhx_categories (name, slug, description, sort, created_at) VALUES (?, ?, ?, ?, ?)'
);
lhxCategories.forEach((item) => lhxInsertCategory.run(item.name, item.slug, item.description, item.sort, lhxNow));

// ---------- 2. 用户 ----------
const lhxPassword = lhxHashPassword('lhx123456');
const lhxUsers = [
  { username: 'admin', nickname: '刘恒湘', email: 'liuhengxiang1021@qq.com', avatar: 'images/avatars/avatar-me.jpg', role: 'admin', createdAt: '2026-11-17 09:20:00' },
  { username: 'demo', nickname: '刘恒湘', email: 'demo@lhx-weixin.cn', avatar: 'images/avatars/avatar-me.jpg', role: 'user', createdAt: '2026-11-19 14:10:00' },
  { username: 'xiaolin', nickname: '小林同学', email: 'xiaolin@lhx-weixin.cn', avatar: 'images/avatars/avatar-3.svg', role: 'user', createdAt: '2026-11-21 10:05:00' },
  { username: 'azhe', nickname: '阿哲', email: 'azhe@lhx-weixin.cn', avatar: 'images/avatars/avatar-4.svg', role: 'user', createdAt: '2026-11-25 16:40:00' },
  { username: 'anran', nickname: '安然', email: 'anran@lhx-weixin.cn', avatar: 'images/avatars/avatar-5.svg', role: 'user', createdAt: '2026-11-27 11:30:00' },
  { username: 'muzi', nickname: '木子', email: 'muzi@lhx-weixin.cn', avatar: 'images/avatars/avatar-3.svg', role: 'user', createdAt: '2026-12-03 08:55:00' },
];

const lhxInsertUser = lhxDb.prepare(
  'INSERT INTO lhx_users (username, password, nickname, email, avatar, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
);
lhxUsers.forEach((item) => {
  lhxInsertUser.run(item.username, lhxPassword, item.nickname, item.email, item.avatar, item.role, item.createdAt);
});

// ---------- 3. 资讯文章 ----------
// 正文使用 HTML 片段，保证详情页内容明显多于列表摘要
const lhxArticles = [
  {
    categoryId: 1,
    title: '微信 4.2.1 for Windows 全新发布',
    summary: '本次更新优化了聊天记录检索速度，新增截图快捷编辑入口，并修复了部分场景下消息提醒延迟的问题。',
    cover: 'images/covers/cover-1.svg',
    author: '微信团队',
    createdAt: '2026-11-24 10:00:00',
    views: 18620,
    likes: 428,
    content: [
      '<p>微信 4.2.1 for Windows 于 2026 年 11 月 24 日正式发布。本次版本以稳定性和日常效率为核心，重点优化了聊天记录的检索速度与截图处理流程。</p>',
      '<h2>本次更新内容</h2>',
      '<ul><li>聊天记录全局搜索速度提升约 40%，支持按图片、文件、链接分类过滤；</li><li>截图后可直接在浮窗中完成打码、标注与复制，无需再打开外部工具；</li><li>修复了部分设备在息屏后消息提醒延迟的问题；</li><li>优化了多显示器环境下窗口拖拽的显示异常。</li></ul>',
      '<h2>升级方式</h2>',
      '<p>已安装微信 Windows 版的用户可在「设置 - 关于微信 - 检查更新」中直接升级；新用户可前往下载页获取 64 位安装包。</p>',
      '<blockquote>提示：升级前建议先在手机端完成一次聊天记录备份，避免因磁盘空间不足导致迁移中断。</blockquote>',
    ].join(''),
  },
  {
    categoryId: 1,
    title: '微信 4.2.1 for Mac 全新发布',
    summary: 'Mac 版同步升级，适配 Apple 芯片与 Intel 双架构，重做了文件传输助手的拖拽体验。',
    cover: 'images/covers/cover-2.svg',
    author: '微信团队',
    createdAt: '2026-11-24 10:10:00',
    views: 13280,
    likes: 316,
    content: [
      '<p>微信 4.2.1 for Mac 与 Windows 版同日发布，继续采用通用二进制包，同时适配 Apple 芯片与 Intel 处理器。</p>',
      '<h2>更新亮点</h2>',
      '<ul><li>文件传输助手支持从访达直接拖拽文件夹，自动压缩后发送；</li><li>深色模式下聊天背景与气泡对比度重新调校；</li><li>视频号窗口支持画中画模式，可置顶播放；</li><li>修复了长时间挂起后重新唤醒时偶发的白屏问题。</li></ul>',
      '<h2>兼容性说明</h2>',
      '<p>本版本最低支持 macOS 12，建议升级至 macOS 14 及以上以获得完整功能体验。企业内网环境下如无法自动更新，可手动下载安装包覆盖安装。</p>',
    ].join(''),
  },
  {
    categoryId: 1,
    title: '微信输入法 4.0.1 for iOS / Android 发布',
    summary: '新增「一键润色」与跨设备剪贴板同步，语音输入支持中英混说自动断句。',
    cover: 'images/covers/cover-3.svg',
    author: '微信团队',
    createdAt: '2026-11-11 15:30:00',
    views: 9640,
    likes: 205,
    content: [
      '<p>微信输入法 4.0.1 于 11 月 11 日发布。本次更新围绕「少打断、快表达」优化了输入链路，并加强了多设备之间的协同能力。</p>',
      '<h2>新增能力</h2>',
      '<ul><li>选中文本后可一键润色，支持正式、简洁、口语三种语气；</li><li>登录同一账号的设备之间可同步剪贴板内容，默认 24 小时自动清理；</li><li>语音输入支持中英文混合识别，并自动添加标点与分段；</li><li>候选词排序引入本地上下文模型，常用表达优先展示。</li></ul>',
      '<h2>隐私说明</h2>',
      '<p>剪贴板同步内容采用端到端加密，服务端不保留明文。用户可在「设置 - 隐私 - 剪贴板同步」中随时关闭并清空历史记录。</p>',
    ].join(''),
  },
  {
    categoryId: 1,
    title: '微信 4.2.0 版本更新说明',
    summary: '聊天窗口支持多标签会话，群公告支持富文本编辑，朋友圈可设置三天内可见范围。',
    cover: 'images/covers/cover-4.svg',
    author: '微信团队',
    createdAt: '2026-11-06 09:20:00',
    views: 21450,
    likes: 512,
    content: [
      '<p>微信 4.2.0 是一次以会话效率为主题的版本更新，重点解决多任务场景下窗口切换频繁的问题。</p>',
      '<h2>会话与群聊</h2>',
      '<ul><li>聊天窗口支持多标签，最多同时打开 8 个会话；</li><li>群公告支持加粗、列表与链接等富文本格式；</li><li>群成员搜索支持按备注名与群昵称同时匹配。</li></ul>',
      '<h2>朋友圈</h2>',
      '<p>朋友圈可见范围新增「最近三天」选项，用户可在发布时单独设置；历史内容也可批量调整可见范围。</p>',
      '<h2>已知问题</h2>',
      '<p>部分用户反馈多标签会话在重启后顺序丢失，该问题已在 4.2.1 中修复。</p>',
    ].join(''),
  },
  {
    categoryId: 1,
    title: '微信 4.1.8 版本更新说明',
    summary: '优化了小程序面板加载速度，新增聊天文件按类型筛选，修复若干已知问题。',
    cover: 'images/covers/cover-5.svg',
    author: '微信团队',
    createdAt: '2026-10-28 11:00:00',
    views: 7750,
    likes: 143,
    content: [
      '<p>微信 4.1.8 主要是一次问题修复版本，同时对小程序的启动链路做了优化。</p>',
      '<h2>优化内容</h2>',
      '<ul><li>小程序面板冷启动加载时间平均缩短 300ms；</li><li>聊天文件支持按文档、图片、视频、压缩包分类筛选；</li><li>修复了部分输入法在搜索框内候选词错位的问题。</li></ul>',
      '<p>如在升级后遇到异常，可通过「设置 - 帮助与反馈 - 提交日志」向官方反馈。</p>',
    ].join(''),
  },
  {
    categoryId: 2,
    title: '微信「文件传输助手」网页版上线新能力',
    summary: '无需登录客户端即可在浏览器与手机之间互传文件，单文件上限提升至 2GB。',
    cover: 'images/covers/cover-6.svg',
    author: '产品观察组',
    createdAt: '2026-11-27 14:20:00',
    views: 15830,
    likes: 389,
    content: [
      '<p>微信文件传输助手网页版近期完成能力升级，用户可在浏览器中扫码登录后直接与手机互传文件，不再依赖桌面客户端。</p>',
      '<h2>能力变化</h2>',
      '<ul><li>单文件上限由 1GB 提升至 2GB；</li><li>支持多文件批量拖拽上传，自动生成传输列表；</li><li>传输记录保留 7 天，可在任意一端继续下载；</li><li>新增传输完成提醒，浏览器通知可自行开启。</li></ul>',
      '<h2>适用场景</h2>',
      '<p>在公共电脑或临时设备上，网页版可以避免安装客户端带来的账号残留风险；对于设计、视频等大文件场景，2GB 上限也基本覆盖日常需求。</p>',
      '<p>需要注意的是，网页版仍需要手机端确认登录，且不支持文件夹直接传输，建议先压缩再发送。</p>',
    ].join(''),
  },
  {
    categoryId: 2,
    title: '视频号小店升级：商品橱窗支持多场景分发',
    summary: '商品橱窗可同时出现在短视频、直播与主页，商家可在后台统一管理分发策略。',
    cover: 'images/covers/cover-1.svg',
    author: '微信生态团队',
    createdAt: '2026-11-25 16:00:00',
    views: 11260,
    likes: 274,
    content: [
      '<p>视频号小店完成新一轮升级，商品橱窗从单一入口扩展为可在短视频、直播间和个人主页多场景分发。</p>',
      '<h2>升级要点</h2>',
      '<ul><li>商家可在后台为同一商品配置不同场景的展示文案与优惠；</li><li>短视频挂载商品支持按人群包定向展示；</li><li>直播间商品讲解卡支持自动轮播，减少主播操作成本；</li><li>新增商品维度的转化漏斗数据看板。</li></ul>',
      '<h2>对商家的影响</h2>',
      '<p>多场景分发意味着同一条内容可以承载更长的转化链路。建议商家先跑通单一场景的数据模型，再逐步扩展，避免预算分散。</p>',
      '<blockquote>数据口径调整：升级后「商品曝光」统计包含主页橱窗，历史数据不做回溯，对比时需注意。</blockquote>',
    ].join(''),
  },
  {
    categoryId: 2,
    title: '微信支付「先享后付」服务开放申请',
    summary: '面向生活服务与零售行业开放，商户可在小程序内接入按次扣款能力。',
    cover: 'images/covers/cover-2.svg',
    author: '微信支付团队',
    createdAt: '2026-11-21 10:40:00',
    views: 8930,
    likes: 168,
    content: [
      '<p>微信支付宣布「先享后付」服务面向生活服务、零售等行业开放申请，商户可在小程序与线下收银场景中接入。</p>',
      '<h2>服务说明</h2>',
      '<ul><li>用户先完成服务体验，再按约定周期自动扣款；</li><li>支持单次与周期性两类扣款模式；</li><li>商户需完成资质审核并签署协议后才能开通；</li><li>提供用户主动关闭与账单查询入口。</li></ul>',
      '<h2>接入建议</h2>',
      '<p>接入前应明确服务边界与退款规则，并在用户授权页面清晰展示扣款金额、周期与取消方式，避免产生投诉。</p>',
    ].join(''),
  },
  {
    categoryId: 2,
    title: '小程序「云开发」新增 AI 能力套件',
    summary: '提供文本生成、图像理解与向量检索三类能力，支持在小程序端直接调用云函数。',
    cover: 'images/covers/cover-3.svg',
    author: '微信开放平台',
    createdAt: '2026-11-19 09:00:00',
    views: 14320,
    likes: 356,
    content: [
      '<p>小程序云开发新增 AI 能力套件，开发者在云函数中即可完成模型调用，无需自行搭建鉴权与转发服务。</p>',
      '<h2>三项核心能力</h2>',
      '<ul><li>文本生成：用于摘要、改写、客服话术等场景；</li><li>图像理解：支持商品图识别与内容审核；</li><li>向量检索：结合云数据库实现语义搜索。</li></ul>',
      '<h2>计费与限额</h2>',
      '<p>AI 能力按调用量计费，新开通的云开发环境每月提供一定额度的免费调用量。建议在测试环境先行压测，评估真实成本。</p>',
      '<p>安全方面，密钥由云开发托管，不会下发到小程序前端，这一点比自建代理更省心。</p>',
    ].join(''),
  },
  {
    categoryId: 2,
    title: '公众号图文支持「合集」连续阅读',
    summary: '作者可将多篇图文组织为合集，读者在文末直接进入下一篇，提升长内容阅读完成率。',
    cover: 'images/covers/cover-4.svg',
    author: '公众号团队',
    createdAt: '2026-11-14 11:30:00',
    views: 6480,
    likes: 121,
    content: [
      '<p>公众号图文新增「合集」能力，作者可以在后台将同一主题的多篇图文组织成连续阅读的合集。</p>',
      '<h2>使用方式</h2>',
      '<ul><li>在图文编辑页选择「加入合集」，可新建或选择已有合集；</li><li>读者阅读完当前文章后，文末展示合集内的下一篇；</li><li>合集支持自定义封面与简介，并生成独立入口。</li></ul>',
      '<h2>运营建议</h2>',
      '<p>合集更适合系列教程、连载观察与专题报道。建议单篇保持独立完整，同时在开头说明本篇文章在合集内的位置。</p>',
    ].join(''),
  },
  {
    categoryId: 3,
    title: '从工具到生态：微信十四年的产品演进',
    summary: '回顾微信从即时通讯工具到数字生活基础设施的关键节点，拆解其产品克制与生态开放逻辑。',
    cover: 'images/covers/cover-5.svg',
    author: '生态观察组',
    createdAt: '2026-11-26 08:30:00',
    views: 20140,
    likes: 604,
    content: [
      '<p>2011 年上线的微信，最初只是一个替代短信的即时通讯工具。十四年后，它已经覆盖社交、支付、内容、服务与硬件等多个层面。</p>',
      '<h2>三个关键阶段</h2>',
      '<ul><li>2011-2013：以消息与语音为核心，完成关系链的原始积累；</li><li>2014-2017：支付、公众号与小程序相继落地，从工具走向平台；</li><li>2018 至今：视频号、企业微信与开放平台补齐内容与产业侧能力。</li></ul>',
      '<h2>克制与开放</h2>',
      '<p>微信的产品哲学常被概括为「克制」：不轻易增加入口，不打断用户关系链。但克制并不等于封闭，小程序、公众号与开放平台构成了完整的开放体系。</p>',
      '<p>对开发者而言，理解这种「入口稀缺 + 能力开放」的结构，比追逐单一功能更重要。</p>',
      '<blockquote>生态的价值不在于功能数量，而在于让外部参与者能以较低成本创造价值。</blockquote>',
    ].join(''),
  },
  {
    categoryId: 3,
    title: '小程序如何重塑线下服务业的数字化入口',
    summary: '从点餐、排队到会员沉淀，小程序正在替代传统 App 与纸质流程，成为线下服务的第一触点。',
    cover: 'images/covers/cover-6.svg',
    author: '生态观察组',
    createdAt: '2026-11-22 13:10:00',
    views: 8760,
    likes: 158,
    content: [
      '<p>在餐饮、零售、美业等线下场景中，小程序已经成为用户接触服务的第一个数字入口。</p>',
      '<h2>典型链路</h2>',
      '<p>扫码进入小程序 → 选择服务或商品 → 微信支付完成交易 → 引导加入会员或关注公众号 → 后续通过订阅消息触达。</p>',
      '<h2>为什么是小程序</h2>',
      '<ul><li>无需下载安装，扫码即用，决策成本低；</li><li>天然复用微信支付与账号体系，转化链路短；</li><li>可通过附近的小程序、搜一搜等入口获得自然流量。</li></ul>',
      '<h2>落地难点</h2>',
      '<p>真正的难点不在开发，而在门店执行：物料摆放、员工引导与后续会员运营，决定了小程序能否从「一次性工具」变成「长期资产」。</p>',
    ].join(''),
  },
  {
    categoryId: 3,
    title: '视频号直播电商的信任机制观察',
    summary: '熟人关系链、内容持续性与售后确定性，共同构成视频号电商的信任基础。',
    cover: 'images/covers/cover-1.svg',
    author: '生态观察组',
    createdAt: '2026-11-18 15:00:00',
    views: 7320,
    likes: 137,
    content: [
      '<p>与货架电商不同，视频号直播电商的成交更多依赖「信任前置」，即用户在进入直播间之前就已经建立了对主播的判断。</p>',
      '<h2>信任的三个来源</h2>',
      '<ul><li>关系链：朋友点赞与推荐带来的社交背书；</li><li>内容持续性：稳定的选题与更新节奏积累专业形象；</li><li>售后确定性：退换货流程是否清晰、响应是否及时。</li></ul>',
      '<h2>观察结论</h2>',
      '<p>短期流量可以靠投流获得，但复购依赖的是稳定预期。对中小商家而言，先把售后与品控做扎实，再谈内容放量，顺序不应颠倒。</p>',
    ].join(''),
  },
  {
    categoryId: 3,
    title: '微信生态里的「银发经济」新机会',
    summary: '适老化改造降低了中老年用户的使用门槛，也让健康、文娱与本地服务出现新的产品空间。',
    cover: 'images/covers/cover-2.svg',
    author: '生态观察组',
    createdAt: '2026-11-12 10:20:00',
    views: 5980,
    likes: 112,
    content: [
      '<p>随着适老化改造的推进，越来越多的中老年用户开始使用小程序完成挂号、缴费、购物与文娱消费。</p>',
      '<h2>需求特征</h2>',
      '<ul><li>操作路径要短，关键按钮要大且语义明确；</li><li>更信任熟人推荐与线下门店背书；</li><li>对价格敏感，但对确定性的服务愿意付费。</li></ul>',
      '<h2>产品建议</h2>',
      '<p>面向该人群的产品应减少层级，避免使用含糊图标；在支付与授权环节提供人工客服入口，比增加更多功能更有价值。</p>',
    ].join(''),
  },
  {
    categoryId: 3,
    title: '企业微信与个人微信协同的边界',
    summary: '客户联系能力持续增强，但企业资产与个人关系的边界仍需在产品设计阶段明确。',
    cover: 'images/covers/cover-3.svg',
    author: '生态观察组',
    createdAt: '2026-11-08 09:40:00',
    views: 5340,
    likes: 96,
    content: [
      '<p>企业微信与个人微信的互通，让企业可以在合规前提下触达客户，但也带来了资产归属与员工流动的问题。</p>',
      '<h2>三类典型问题</h2>',
      '<ul><li>客户关系沉淀在企业侧还是员工个人侧；</li><li>离职继承流程是否顺畅、记录是否完整；</li><li>营销触达频率与用户打扰之间的平衡。</li></ul>',
      '<h2>设计建议</h2>',
      '<p>建议在制度层面先明确客户资产归属，再通过企业微信的会话存档与客户继承能力落地。产品设计上，应把「服务」放在「营销」之前。</p>',
    ].join(''),
  },
  {
    categoryId: 4,
    title: '五个被忽略的微信存储清理技巧',
    summary: '从聊天附件到小程序缓存，系统性地释放手机空间，避免误删重要记录。',
    cover: 'images/covers/cover-4.svg',
    author: '效率指南',
    createdAt: '2026-12-02 09:10:00',
    views: 17640,
    likes: 472,
    content: [
      '<p>微信占用空间偏大，往往不是聊天文字的问题，而是图片、视频与小程序缓存长期堆积。</p>',
      '<h2>五个清理入口</h2>',
      '<ul><li>设置 - 通用 - 存储空间：按聊天对象查看占用，优先清理大文件；</li><li>聊天中的「文件」入口：按类型筛选并批量删除过期文档；</li><li>小程序面板：清理不常用小程序的缓存数据；</li><li>朋友圈缓存：在存储空间中单独清理，不影响已发布内容；</li><li>视频号观看记录：关闭自动缓存可显著减少占用。</li></ul>',
      '<h2>注意事项</h2>',
      '<p>清理聊天文件前，建议先通过「聊天记录迁移与备份」保存重要内容。删除的文件无法从服务器恢复。</p>',
      '<blockquote>小技巧：在存储空间页面按占用从大到小排序，通常前三个会话就能释放一半以上空间。</blockquote>',
    ].join(''),
  },
  {
    categoryId: 4,
    title: '微信聊天记录备份与迁移完全指南',
    summary: '对比电脑备份、手机迁移与云端方案，给出换机场景下的可靠操作顺序。',
    cover: 'images/covers/cover-5.svg',
    author: '效率指南',
    createdAt: '2026-11-28 14:00:00',
    views: 12480,
    likes: 298,
    content: [
      '<p>换手机时最容易出问题的环节就是聊天记录迁移。不同方案适用于不同场景，操作顺序也有讲究。</p>',
      '<h2>三种方案对比</h2>',
      '<ul><li>电脑备份：容量大、可长期保存，适合重要资料的定期归档；</li><li>手机间迁移：速度快，适合换机时一次性转移；</li><li>云端迁移：依赖网络与会员容量，适合少量关键会话。</li></ul>',
      '<h2>推荐顺序</h2>',
      '<p>先在旧手机上完成一次电脑备份 → 使用手机迁移将记录转移到新机 → 在新机核对关键会话与文件 → 确认无误后再清理旧机数据。</p>',
      '<p>迁移过程中请保持两台设备电量充足并连接同一稳定网络，避免中途锁屏导致中断。</p>',
    ].join(''),
  },
  {
    categoryId: 4,
    title: '如何用微信「收藏」搭建个人知识库',
    summary: '利用标签、笔记与收藏笔记的组合，把碎片信息整理成可检索的结构化资料。',
    cover: 'images/covers/cover-6.svg',
    author: '效率指南',
    createdAt: '2026-11-16 11:20:00',
    views: 9120,
    likes: 189,
    content: [
      '<p>微信收藏不只是「稍后读」，配合标签与笔记，可以成为一个轻量的个人知识库。</p>',
      '<h2>三步搭建</h2>',
      '<ul><li>统一标签体系：按主题而非来源打标签，例如「前端 / CSS / 布局」；</li><li>收藏时补充一句话摘要，方便日后检索；</li><li>每周固定时间整理一次，把零散内容合并为收藏笔记。</li></ul>',
      '<h2>检索技巧</h2>',
      '<p>收藏页支持按类型与标签筛选，搜索时优先使用标签关键词而非原文片段，命中率更高。</p>',
    ].join(''),
  },
  {
    categoryId: 4,
    title: '微信隐私设置清单：这 8 项建议逐一检查',
    summary: '从朋友圈可见范围到授权管理，按清单逐项确认，降低个人信息暴露风险。',
    cover: 'images/covers/cover-1.svg',
    author: '安全中心',
    createdAt: '2026-11-10 16:40:00',
    views: 15360,
    likes: 401,
    content: [
      '<p>微信的隐私设置分散在多个入口，建议按以下清单逐项检查，尤其是长期未更新的老账号。</p>',
      '<h2>检查清单</h2>',
      '<ul><li>朋友圈默认可见范围与历史内容范围；</li><li>「添加我的方式」是否全部开启；</li><li>授权管理中的第三方应用是否仍在使用；</li><li>登录设备管理，移除不常用设备；</li><li>个性化广告推荐开关；</li><li>位置信息授权范围；</li><li>群聊邀请确认；</li><li>支付安全中的免密额度与扣款顺序。</li></ul>',
      '<h2>建议</h2>',
      '<p>每季度检查一次登录设备与授权列表，发现陌生设备立即下线并修改密码。密码应避免与其他平台复用。</p>',
    ].join(''),
  },
  {
    categoryId: 4,
    title: '微信支付安全：识别三类常见诈骗话术',
    summary: '冒充客服、虚假退款与刷单返利是高频套路，掌握识别要点可有效避免资金损失。',
    cover: 'images/covers/cover-2.svg',
    author: '安全中心',
    createdAt: '2026-11-04 10:00:00',
    views: 10870,
    likes: 233,
    content: [
      '<p>微信支付的安全能力在持续增强，但诈骗更多发生在「话术」层面，识别套路比技术防护更关键。</p>',
      '<h2>三类高频话术</h2>',
      '<ul><li>冒充客服：以账户异常、理赔退款为由索要验证码；</li><li>虚假退款：发送仿冒链接，诱导填写银行卡与密码；</li><li>刷单返利：先小额返现获取信任，再诱导大额转账。</li></ul>',
      '<h2>识别要点</h2>',
      '<p>官方客服不会主动索要验证码、密码或要求转账；退款会原路返回，不需要提供银行卡信息；任何「先垫付后返利」的兼职都存在高风险。</p>',
      '<p>如已产生损失，请第一时间在微信内投诉并拨打 110，同时保留聊天记录与转账凭证。</p>',
    ].join(''),
  },
];

const lhxInsertArticle = lhxDb.prepare(`
  INSERT INTO lhx_articles (title, summary, content, cover, category_id, author, views, likes, status, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
`);

lhxArticles.forEach((item) => {
  lhxInsertArticle.run(
    item.title,
    item.summary,
    item.content,
    item.cover,
    item.categoryId,
    item.author,
    item.views,
    item.likes,
    item.createdAt,
    item.createdAt
  );
});

// ---------- 4. 评论 ----------
const lhxComments = [
  { articleId: 1, userId: 2, content: '截图直接打码这个功能太实用了，终于不用再开别的工具。', createdAt: '2026-11-24 11:20:00' },
  { articleId: 1, userId: 3, content: '搜索速度确实快了不少，按文件类型筛选也很好用。', createdAt: '2026-11-24 13:05:00' },
  { articleId: 1, userId: 4, content: '希望后续能支持自定义快捷键。', createdAt: '2026-11-25 09:15:00' },
  { articleId: 6, userId: 5, content: '网页版传大文件很方便，临时电脑上不用装客户端了。', createdAt: '2026-11-27 15:40:00' },
  { articleId: 6, userId: 2, content: '2GB 上限够用了，不过还是希望支持文件夹。', createdAt: '2026-11-27 18:22:00' },
  { articleId: 7, userId: 3, content: '多场景分发对商家来说是个好消息，重点还是内容质量。', createdAt: '2026-11-25 17:10:00' },
  { articleId: 11, userId: 4, content: '写得很清楚，三个阶段划分很有启发。', createdAt: '2026-11-26 10:30:00' },
  { articleId: 11, userId: 5, content: '「入口稀缺 + 能力开放」这个总结到位。', createdAt: '2026-11-26 12:00:00' },
  { articleId: 16, userId: 2, content: '按占用排序这招立竿见影，清了 6 个 G。', createdAt: '2026-12-02 10:20:00' },
  { articleId: 16, userId: 6, content: '小程序缓存确实容易被忽略，感谢提醒。', createdAt: '2026-12-02 11:45:00' },
  { articleId: 17, userId: 3, content: '换机前看到这篇，按顺序操作很顺利。', createdAt: '2026-11-28 16:30:00' },
  { articleId: 19, userId: 4, content: '登录设备管理这一项很多人没注意，建议都检查一下。', createdAt: '2026-11-10 18:20:00' },
  { articleId: 19, userId: 5, content: '已经按清单逐项确认过了，安心不少。', createdAt: '2026-11-11 09:05:00' },
  { articleId: 20, userId: 6, content: '家里老人差点被骗，这类科普很有必要。', createdAt: '2026-11-04 14:10:00' },
];

const lhxInsertComment = lhxDb.prepare(
  'INSERT INTO lhx_comments (article_id, user_id, content, status, created_at) VALUES (?, ?, ?, 1, ?)'
);
lhxComments.forEach((item) => lhxInsertComment.run(item.articleId, item.userId, item.content, item.createdAt));

// ---------- 5. 收藏（刘恒湘 demo） ----------
const lhxFavorites = [1, 6, 11, 16, 19];
const lhxInsertFavorite = lhxDb.prepare(
  'INSERT OR IGNORE INTO lhx_favorites (user_id, article_id, created_at) VALUES (2, ?, ?)'
);
lhxFavorites.forEach((articleId) => lhxInsertFavorite.run(articleId, lhxNow));

// ============================================================
//                      微信桌面客户端演示数据
// ============================================================

// ---------- 6. 联系人（owner_id = 2，即 demo 账号） ----------
const lhxContacts = [
  { id: 1, wechatId: 'gumimi_1024', nickname: '咕咪（围巾）', remark: '咕咪', avatar: 'images/avatars/avatar-gumi.jpg', kind: 'person', members: 0, region: '上海 浦东', signature: '今天也要好好吃饭。', phone: '138 0013 8000', email: 'gumimi@lhx-weixin.cn', tags: '同学,摄影', letter: 'G', starred: 1 },
  { id: 2, wechatId: 'ddoo_group', nickname: '大东软互助交流群', remark: null, avatar: 'images/avatars/group-1.svg', kind: 'group', members: 328, region: null, signature: null, phone: null, email: null, tags: '学习,互助', letter: 'D', starred: 0 },
  { id: 3, wechatId: 'official_account', nickname: '公众号', remark: null, avatar: 'images/avatars/official.svg', kind: 'official', members: 0, region: null, signature: null, phone: null, email: null, tags: null, letter: 'G', starred: 0 },
  { id: 4, wechatId: 'neusoft_class_group', nickname: '东软代课群', remark: null, avatar: 'images/avatars/group-2.svg', kind: 'group', members: 96, region: null, signature: null, phone: null, email: null, tags: '课程', letter: 'D', starred: 0 },
  { id: 5, wechatId: 'cs24001_group', nickname: '计算机24001聊天群', remark: null, avatar: 'images/avatars/group-3.svg', kind: 'group', members: 42, region: null, signature: null, phone: null, email: null, tags: '班级', letter: 'J', starred: 0 },
  { id: 6, wechatId: 'service_account', nickname: '服务号', remark: null, avatar: 'images/avatars/official-2.svg', kind: 'official', members: 0, region: null, signature: null, phone: null, email: null, tags: null, letter: 'F', starred: 0 },
  { id: 7, wechatId: 'wxpay', nickname: '微信支付', remark: null, avatar: 'images/avatars/pay.svg', kind: 'official', members: 0, region: null, signature: null, phone: null, email: null, tags: null, letter: 'W', starred: 0 },
  { id: 8, wechatId: 'filehelper', nickname: '文件传输助手', remark: null, avatar: 'images/avatars/helper.svg', kind: 'helper', members: 0, region: null, signature: null, phone: null, email: null, tags: null, letter: 'W', starred: 0 },
  { id: 9, wechatId: 'baobao_1111', nickname: '宝～', remark: '宝～', avatar: 'images/avatars/avatar-bao.jpg', kind: 'person', members: 0, region: '辽宁 大连', signature: '慢慢来，比较快。', phone: '139 0013 9000', email: 'bao@lhx-weixin.cn', tags: '好友', letter: 'B', starred: 1 },
  { id: 10, wechatId: 'product_helper', nickname: '产品小助手', remark: null, avatar: 'images/avatars/avatar-bot.jpg', kind: 'person', members: 0, region: '广东 深圳', signature: '有问题随时找我。', phone: null, email: 'helper@lhx-weixin.cn', tags: '工作', letter: 'C', starred: 0 },
  { id: 11, wechatId: 'zhangming_92', nickname: '张明', remark: null, avatar: 'images/avatars/avatar-zhangming.jpg', kind: 'person', members: 0, region: '辽宁 沈阳', signature: '代码写得少，bug 就少。', phone: '137 0013 7000', email: 'zhangming@lhx-weixin.cn', tags: '同学', letter: 'Z', starred: 0 },
  { id: 12, wechatId: 'lisiyuan_l', nickname: '李思远', remark: null, avatar: 'images/avatars/avatar-lisiyuan.jpg', kind: 'person', members: 0, region: '吉林 长春', signature: '今天也要早睡。', phone: null, email: 'lisiyuan@lhx-weixin.cn', tags: '同学', letter: 'L', starred: 0 },
  { id: 13, wechatId: 'wangxiaoyu_w', nickname: '王小雨', remark: null, avatar: 'images/avatars/avatar-wangxiaoyu.jpg', kind: 'person', members: 0, region: '山东 青岛', signature: '认真生活，认真写代码。', phone: null, email: 'wangxiaoyu@lhx-weixin.cn', tags: '同学,项目', letter: 'W', starred: 0 },
  { id: 14, wechatId: 'chengong_dev', nickname: '陈工', remark: '陈工', avatar: 'images/avatars/avatar-12.svg', kind: 'person', members: 0, region: '北京 海淀', signature: '先把接口文档写清楚。', phone: '136 0013 6000', email: 'chengong@lhx-weixin.cn', tags: '项目,前端', letter: 'C', starred: 0 },
  { id: 15, wechatId: 'mama_family', nickname: '妈妈', remark: '妈妈', avatar: 'images/avatars/avatar-mama.jpg', kind: 'person', members: 0, region: '辽宁 大连', signature: '好好吃饭，早点睡觉。', phone: '135 0013 5000', email: null, tags: '家人', letter: 'M', starred: 1 },
  { id: 16, wechatId: 'teacher_wang', nickname: '王老师', remark: '王老师', avatar: 'images/avatars/avatar-teacher.jpg', kind: 'person', members: 0, region: '辽宁 大连', signature: '认真做事，踏实做人。', phone: null, email: 'wang@lhx-weixin.cn', tags: '老师', letter: 'W', starred: 1 },
  { id: 17, wechatId: 'li_student', nickname: '李同学', remark: '李同学', avatar: 'images/avatars/avatar-lixuesheng.jpg', kind: 'person', members: 0, region: '辽宁 沈阳', signature: '图书馆常驻选手。', phone: null, email: null, tags: '同学', letter: 'L', starred: 0 },
  { id: 18, wechatId: 'zhou_pm', nickname: '周产品', remark: '周产品', avatar: 'images/avatars/avatar-3.svg', kind: 'person', members: 0, region: '北京 朝阳', signature: '需求先对齐，再动手。', phone: '133 0013 3000', email: 'zhou@lhx-weixin.cn', tags: '工作,产品', letter: 'Z', starred: 0 },
  { id: 19, wechatId: 'brother_ge', nickname: '哥哥', remark: '哥哥', avatar: 'images/avatars/avatar-brother.jpg', kind: 'person', members: 0, region: '山东 济南', signature: '常回家看看。', phone: '132 0013 2000', email: null, tags: '家人', letter: 'G', starred: 0 },
  { id: 20, wechatId: 'courier_dl', nickname: '快递小哥', remark: '快递小哥', avatar: 'images/avatars/avatar-5.svg', kind: 'person', members: 0, region: '辽宁 大连', signature: '您的快递正在派送中。', phone: '131 0013 1000', email: null, tags: null, letter: 'K', starred: 0 },
  { id: 21, wechatId: 'photo_club', nickname: '摄影交流群', remark: null, avatar: 'images/avatars/group-2.svg', kind: 'group', members: 128, region: null, signature: null, phone: null, email: null, tags: '摄影', letter: 'S', starred: 0 },
  { id: 22, wechatId: 'reading_club', nickname: '读书会群', remark: null, avatar: 'images/avatars/group-3.svg', kind: 'group', members: 56, region: null, signature: null, phone: null, email: null, tags: '读书', letter: 'D', starred: 0 },
];

const lhxInsertContact = lhxDb.prepare(`
  INSERT INTO lhx_contacts
    (id, owner_id, wechat_id, nickname, remark, avatar, kind, member_count, region, signature, phone, email, tags, letter, starred, created_at)
  VALUES (?, 2, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
lhxContacts.forEach((item) => {
  lhxInsertContact.run(
    item.id, item.wechatId, item.nickname, item.remark, item.avatar, item.kind,
    item.members, item.region, item.signature, item.phone, item.email,
    item.tags, item.letter, item.starred, '2026-11-01 10:00:00'
  );
});

// ---------- 7. 会话 ----------
const lhxConversations = [
  { id: 1, contactId: 1, last: '我现在腰开始疼了', time: '2026-12-03 14:28:00', unread: 0, pinned: 0, muted: 0 },
  { id: 2, contactId: 2, last: '李思远：好的老师', time: '2026-12-03 14:14:00', unread: 3, pinned: 0, muted: 0 },
  { id: 3, contactId: 3, last: '[2条] 微信 4.2.1 for Windows 全新发布', time: '2026-12-03 14:03:00', unread: 1, pinned: 0, muted: 0 },
  { id: 4, contactId: 4, last: '王小雨：那我负责接口和数据库。', time: '2026-12-03 12:38:00', unread: 1, pinned: 0, muted: 1 },
  { id: 5, contactId: 5, last: '李思远：我差 0.5 分，下午去问下辅导员。', time: '2026-12-03 12:30:00', unread: 0, pinned: 0, muted: 0 },
  { id: 6, contactId: 6, last: '中国移动：您本月流量已使用 80%', time: '2026-12-03 11:28:00', unread: 0, pinned: 0, muted: 0 },
  { id: 7, contactId: 7, last: '零钱提现成功 ¥1,000.00', time: '2026-12-06 17:29:00', unread: 0, pinned: 0, muted: 0 },
  { id: 8, contactId: 8, last: '[聊天记录]', time: '2026-12-03 10:14:00', unread: 0, pinned: 1, muted: 0 },
  { id: 9, contactId: 9, last: '晚安啦', time: '2026-12-02 21:34:00', unread: 0, pinned: 0, muted: 0 },
  { id: 10, contactId: 10, last: '好的，谢谢', time: '2026-12-03 09:45:00', unread: 0, pinned: 0, muted: 0 },
  { id: 11, contactId: 16, last: '王老师：第三章的案例分析再补两个', time: '2026-12-03 09:20:00', unread: 1, pinned: 0, muted: 0 },
  { id: 12, contactId: 17, last: '李同学：可以，三点左右', time: '2026-12-03 10:30:00', unread: 2, pinned: 0, muted: 0 },
  { id: 13, contactId: 18, last: '我：收到，我下午看', time: '2026-12-03 11:08:00', unread: 0, pinned: 0, muted: 0 },
  { id: 14, contactId: 19, last: '我：回，周六上午到', time: '2026-12-03 12:20:00', unread: 1, pinned: 0, muted: 0 },
  { id: 15, contactId: 20, last: '快递小哥：您的快递已放至菜鸟驿站', time: '2026-12-03 13:02:00', unread: 0, pinned: 0, muted: 0 },
  { id: 16, contactId: 21, last: '阿哲：下次一起去拍', time: '2026-12-03 13:45:00', unread: 5, pinned: 0, muted: 1 },
  { id: 17, contactId: 22, last: '小林：周六晚八点线上讨论', time: '2026-12-03 14:07:00', unread: 0, pinned: 0, muted: 0 },
];

const lhxInsertConversation = lhxDb.prepare(`
  INSERT INTO lhx_conversations (id, owner_id, contact_id, last_message, last_time, unread, pinned, muted, created_at)
  VALUES (?, 2, ?, ?, ?, ?, ?, ?, '2026-11-01 10:00:00')
`);
lhxConversations.forEach((item) => {
  lhxInsertConversation.run(item.id, item.contactId, item.last, item.time, item.unread, item.pinned, item.muted);
});

// ---------- 8. 聊天消息 ----------
const lhxMessages = [
  // 咕咪
  { conv: 1, sender: 'other', type: 'text', content: '在吗？刚看到你发的朋友圈，那张后山的照片拍得真好看', time: '2026-12-03 13:58:00' },
  { conv: 1, sender: 'me', type: 'text', content: '哈哈谢谢，下午光线刚好', time: '2026-12-03 14:01:00' },
  { conv: 1, sender: 'other', type: 'text', content: '下次去记得叫上我，我最近也想出去走走', time: '2026-12-03 14:03:00' },
  { conv: 1, sender: 'me', type: 'image', content: 'images/chat/chat-scenery-1.jpg', extra: { w: 408, h: 900 }, time: '2026-12-03 14:05:00' },
  { conv: 1, sender: 'other', type: 'text', content: '这个角度的色彩绝了', time: '2026-12-03 14:06:00' },
  { conv: 1, sender: 'other', type: 'image', content: 'images/chat/chat-scenery-2.jpg', extra: { w: 675, h: 900 }, time: '2026-12-03 14:12:00' },
  { conv: 1, sender: 'me', type: 'text', content: '你这张是在星海拍的吧', time: '2026-12-03 14:15:00' },
  { conv: 1, sender: 'other', type: 'text', content: '对，傍晚六点多，人特别少', time: '2026-12-03 14:16:00' },
  { conv: 1, sender: 'me', type: 'sticker', content: 'images/moments/sticker-1.svg', extra: { w: 1, h: 1 }, time: '2026-12-03 14:20:00' },
  { conv: 1, sender: 'me', type: 'text', content: '我现在腰开始疼了', time: '2026-12-03 14:28:00' },

  // 大东软互助交流群
  { conv: 2, sender: 'other', name: '辅导员-李老师', avatar: 'images/avatars/avatar-12.svg', type: 'text', content: '各位同学，本周五前把课程设计初稿交到学习通，注意格式统一。', time: '2026-12-03 13:36:00' },
  { conv: 2, sender: 'other', name: '陈工', avatar: 'images/avatars/avatar-12.svg', type: 'text', content: '收到', time: '2026-12-03 13:38:00' },
  { conv: 2, sender: 'other', name: '王小雨', avatar: 'images/avatars/avatar-wangxiaoyu.jpg', type: 'text', content: '请问初稿需要包含数据库设计吗？', time: '2026-12-03 13:52:00' },
  { conv: 2, sender: 'other', name: '辅导员-李老师', avatar: 'images/avatars/avatar-12.svg', type: 'text', content: '需要，E-R 图和建表语句一并放进去。', time: '2026-12-03 13:55:00' },
  { conv: 2, sender: 'other', name: '李思远', avatar: 'images/avatars/avatar-lisiyuan.jpg', type: 'text', content: '好的老师', time: '2026-12-03 14:14:00' },

  // 公众号
  { conv: 3, sender: 'other', type: 'text', content: '你关注的公众号更新了 2 篇文章', time: '2026-12-03 14:00:00' },
  { conv: 3, sender: 'other', type: 'link', content: '微信 4.2.1 for Windows 全新发布', extra: { articleId: 1, title: '微信 4.2.1 for Windows 全新发布', summary: '本次更新优化了聊天记录检索速度，新增截图快捷编辑入口。', cover: 'images/covers/cover-1.svg' }, time: '2026-12-03 14:03:00' },
  { conv: 3, sender: 'other', type: 'link', content: '五个被忽略的微信存储清理技巧', extra: { articleId: 16, title: '五个被忽略的微信存储清理技巧', summary: '从聊天附件到小程序缓存，系统性地释放手机空间。', cover: 'images/covers/cover-4.svg' }, time: '2026-12-03 14:03:00' },

  // 东软代课群
  { conv: 4, sender: 'other', name: '班长 umko', avatar: 'images/avatars/avatar-8.svg', type: 'text', content: '期末大作业的分组名单我发群里了，大家看一下有没有遗漏。', time: '2026-12-03 12:20:00' },
  { conv: 4, sender: 'other', name: '陈工', avatar: 'images/avatars/avatar-12.svg', type: 'text', content: '我们组三个人，选题是校园二手交易小程序。', time: '2026-12-03 12:26:00' },
  { conv: 4, sender: 'me', type: 'text', content: '可以，我做前端。', time: '2026-12-03 12:30:00' },
  { conv: 4, sender: 'other', name: '王小雨', avatar: 'images/avatars/avatar-wangxiaoyu.jpg', type: 'text', content: '那我负责接口和数据库。', time: '2026-12-03 12:38:00' },

  // 计算机24001聊天群
  { conv: 5, sender: 'other', name: '葛聪慧', avatar: 'images/avatars/avatar-6.svg', type: 'text', content: '素质学分没够的同学记得去补，截止到这周五。', time: '2026-12-03 10:28:00' },
  { conv: 5, sender: 'other', name: '张明', avatar: 'images/avatars/avatar-zhangming.jpg', type: 'text', content: '收到，感谢提醒', time: '2026-12-03 10:31:00' },
  { conv: 5, sender: 'other', name: '李思远', avatar: 'images/avatars/avatar-lisiyuan.jpg', type: 'text', content: '我差 0.5 分，下午去问下辅导员。', time: '2026-12-03 12:30:00' },

  // 服务号
  { conv: 6, sender: 'other', type: 'text', content: '美团钱包：您有一笔支付成功提醒，金额 ¥23.50。', time: '2026-12-03 11:20:00' },
  { conv: 6, sender: 'other', type: 'text', content: '中国移动：您本月流量已使用 80%，剩余 4.2GB。', time: '2026-12-03 11:28:00' },

  // 微信支付（真实支付凭证卡片）
  {
    conv: 7, sender: 'other', type: 'pay-receipt', content: '支付成功',
    extra: {
      merchant: '清泉包子铺', payMethod: '使用零钱支付', amount: '6.00',
      rows: [{ label: '交易状态', value: '支付成功，对方已收款' }],
      links: ['查看交易详情'],
    },
    time: '2026-12-06 09:42:00',
  },
  {
    conv: 7, sender: 'other', type: 'pay-notice', content: '查看交易详情',
    extra: {
      links: [{ text: '查看交易详情' }, { text: '留言', desc: '可给对方留言复购、咨询' }],
    },
    time: '2026-12-06 11:40:00',
  },
  {
    conv: 7, sender: 'other', type: 'pay-service', content: '「先享后付」服务使用通知',
    extra: {
      app: '微信支付分',
      title: '「先享后付」服务使用通知',
      rows: [
        { label: '服务商家', value: '智云悦购' },
        { label: '先享服务', value: '先选后付款' },
        { label: '付款方式', value: '优先从零钱自动支付' },
      ],
      links: ['查看服务使用详情'],
      score: '632分',
    },
    time: '2026-12-06 11:43:00',
  },
  {
    conv: 7, sender: 'other', type: 'pay-receipt', content: '支付成功',
    extra: {
      merchant: '智云食品', payMethod: '通过零钱扣款', amount: '3.00',
      rows: [
        { label: '扣款服务', value: '智云悦购' },
        { label: '扣款内容', value: '先享后付' },
      ],
      links: ['查看订单详情'],
    },
    time: '2026-12-06 11:44:00',
  },
  {
    conv: 7, sender: 'other', type: 'pay-notice', content: '零钱提现成功',
    extra: {
      rows: [
        { label: '提现银行', value: '建设银行(4131)' },
        { label: '提现时间', value: '2026-12-06 17:28:57' },
        { label: '到账时间', value: '2026-12-06 17:28:57' },
        { label: '备注', value: '如有银行入账结果等问题，轻触消息可查看详情和联系银行客服等' },
      ],
      tip: '本次提现服务费 ¥0.05 已全免',
      links: [{ text: '查看此银行卡余额' }, { text: '提现笔笔省', desc: '领取提现免费券' }],
    },
    time: '2026-12-06 17:28:57',
  },
  {
    conv: 7, sender: 'other', type: 'pay-service', content: '本次提现服务费全免',
    extra: {
      title: '本次提现服务费全免',
      rows: [
        { label: '活动', value: '提现服务费免单' },
        { label: '详情', value: '¥0.05 提现服务费已全部免除' },
      ],
      links: ['去节省更多提现服务费'],
    },
    time: '2026-12-06 17:29:00',
  },

  // 文件传输助手
  { conv: 8, sender: 'me', type: 'file', content: '高级网页设计I-项目指导书.pdf', extra: { name: '高级网页设计I-项目指导书.pdf', size: '2.4 MB' }, time: '2026-12-03 10:02:00' },
  { conv: 8, sender: 'me', type: 'file', content: '微信客户端-参考截图.png', extra: { name: '微信客户端-参考截图.png', size: '1.1 MB' }, time: '2026-12-03 10:05:00' },
  { conv: 8, sender: 'me', type: 'image', content: 'images/chat/chat-1.jpg', extra: { w: 385, h: 900 }, time: '2026-12-03 10:08:00' },
  { conv: 8, sender: 'me', type: 'text', content: '聊天记录已备份到本机', time: '2026-12-03 10:14:00' },

  // 宝～
  { conv: 9, sender: 'other', type: 'text', content: '今天降温了，记得加衣服', time: '2026-12-02 21:10:00' },
  { conv: 9, sender: 'me', type: 'text', content: '知道啦，你也是', time: '2026-12-02 21:12:00' },
  { conv: 9, sender: 'other', type: 'text', content: '晚安，早点睡', time: '2026-12-02 21:30:00' },
  { conv: 9, sender: 'other', type: 'text', content: '晚安啦', time: '2026-12-02 21:34:00' },

  // 产品小助手
  { conv: 10, sender: 'other', type: 'text', content: '你好，我是产品小助手，可以帮你快速了解微信桌面端的新功能。', time: '2026-12-03 09:40:00' },
  { conv: 10, sender: 'other', type: 'text', content: '试试问我：怎么把聊天记录迁移到新电脑？', time: '2026-12-03 09:41:00' },
  { conv: 10, sender: 'me', type: 'text', content: '好的，谢谢', time: '2026-12-03 09:45:00' },

  // 王老师
  { conv: 11, sender: 'other', type: 'text', content: '论文初稿我看过了，整体不错', time: '2026-12-03 09:12:00' },
  { conv: 11, sender: 'me', type: 'text', content: '谢谢老师，还有哪些地方要改？', time: '2026-12-03 09:18:00' },
  { conv: 11, sender: 'other', type: 'text', content: '第三章的案例分析再补两个', time: '2026-12-03 09:20:00' },

  // 李同学
  { conv: 12, sender: 'other', type: 'text', content: '下午图书馆三楼见？', time: '2026-12-03 10:26:00' },
  { conv: 12, sender: 'me', type: 'text', content: '可以，三点左右', time: '2026-12-03 10:30:00' },

  // 周产品
  { conv: 13, sender: 'other', type: 'text', content: '新版原型我发你邮箱了', time: '2026-12-03 11:05:00' },
  { conv: 13, sender: 'me', type: 'text', content: '收到，我下午看', time: '2026-12-03 11:08:00' },

  // 哥哥
  { conv: 14, sender: 'other', type: 'text', content: '周末回家吃饭不？', time: '2026-12-03 12:18:00' },
  { conv: 14, sender: 'me', type: 'text', content: '回，周六上午到', time: '2026-12-03 12:20:00' },

  // 快递小哥
  { conv: 15, sender: 'other', type: 'text', content: '您的快递已放至菜鸟驿站，取件码 8-2-3021', time: '2026-12-03 13:02:00' },

  // 摄影交流群
  { conv: 16, sender: 'other', name: '阿哲', avatar: 'images/avatars/avatar-9.svg', type: 'image', content: 'images/chat/chat-snowman.jpg', extra: { w: 408, h: 900 }, time: '2026-12-03 13:40:00' },
  { conv: 16, sender: 'other', name: '咕咪', avatar: 'images/avatars/avatar-gumi.jpg', type: 'text', content: '用的什么镜头？', time: '2026-12-03 13:41:00' },
  { conv: 16, sender: 'other', name: '阿哲', avatar: 'images/avatars/avatar-9.svg', type: 'text', content: '24-70，光圈 8', time: '2026-12-03 13:42:00' },
  { conv: 16, sender: 'me', type: 'text', content: '构图真舒服', time: '2026-12-03 13:44:00' },
  { conv: 16, sender: 'other', name: '阿哲', avatar: 'images/avatars/avatar-9.svg', type: 'text', content: '下次一起去拍', time: '2026-12-03 13:45:00' },

  // 读书会群
  { conv: 17, sender: 'other', name: '木子', avatar: 'images/avatars/avatar-5.svg', type: 'text', content: '本周共读《人类简史》第三章', time: '2026-12-03 14:06:00' },
  { conv: 17, sender: 'other', name: '小林', avatar: 'images/avatars/avatar-3.svg', type: 'text', content: '周六晚八点线上讨论', time: '2026-12-03 14:07:00' },
];

const lhxInsertMessage = lhxDb.prepare(`
  INSERT INTO lhx_messages (conversation_id, sender, sender_name, sender_avatar, content_type, content, extra, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);
lhxMessages.forEach((item) => {
  lhxInsertMessage.run(
    item.conv, item.sender, item.name || null, item.avatar || null,
    item.type, item.content, item.extra ? JSON.stringify(item.extra) : null, item.time
  );
});

// ---------- 9. 朋友圈 ----------
const lhxMoments = [
  { id: 1, userId: 3, content: '期末周的第一杯咖啡，续命成功。', images: 'images/moments/m-coffee.jpg', location: '大连 · 东软信息学院', time: '2026-12-03 09:12:00' },
  { id: 2, userId: 2, content: '后山的秋天，随手一拍都是壁纸。', images: 'images/moments/m-hill-1.jpg,images/moments/m-hill-2.jpg,images/moments/m-hill-3.jpg', location: '大连 · 软件园', time: '2026-12-02 17:40:00' },
  { id: 3, userId: 4, content: '跑完五公里，风有点凉，但很爽。', images: null, location: '大连 · 星海广场', time: '2026-12-02 07:20:00' },
  { id: 4, userId: 5, content: '第一次做巴斯克，卖相还过得去吧？', images: 'images/moments/m-basque.jpg', location: '家里', time: '2026-11-28 20:05:00' },
  { id: 5, userId: 6, content: '把收藏夹按主题重新整理了一遍，世界清静了。', images: 'images/moments/m-favorites.jpg', location: null, time: '2026-11-27 22:10:00' },
  { id: 6, userId: 2, content: '用原生 JS 把聊天窗口写完了，明天继续接口联调。', images: null, location: '图书馆三楼', time: '2026-11-26 23:18:00' },
];

const lhxInsertMoment = lhxDb.prepare(
  'INSERT INTO lhx_moments (id, user_id, content, images, location, created_at) VALUES (?, ?, ?, ?, ?, ?)'
);
lhxMoments.forEach((item) => lhxInsertMoment.run(item.id, item.userId, item.content, item.images, item.location, item.time));

const lhxMomentLikes = [
  [1, 2], [1, 4], [2, 3], [2, 5], [2, 6], [3, 2], [4, 2], [4, 3], [5, 2], [6, 3],
];
const lhxInsertMomentLike = lhxDb.prepare(
  'INSERT OR IGNORE INTO lhx_moment_likes (moment_id, user_id, created_at) VALUES (?, ?, ?)'
);
lhxMomentLikes.forEach(([momentId, userId]) => lhxInsertMomentLike.run(momentId, userId, '2026-12-03 10:00:00'));

const lhxMomentComments = [
  { momentId: 1, userId: 2, content: '同款续命，今天第三杯了', time: '2026-12-03 09:30:00' },
  { momentId: 1, userId: 4, content: '带一杯到实验室呗', time: '2026-12-03 09:41:00' },
  { momentId: 2, userId: 3, content: '第三张构图好看', time: '2026-12-02 18:02:00' },
  { momentId: 2, userId: 5, content: '这是后山哪条路？', time: '2026-12-02 18:25:00' },
  { momentId: 3, userId: 2, content: '自律的人最可怕', time: '2026-12-02 08:10:00' },
  { momentId: 4, userId: 2, content: '看着就很香', time: '2026-11-28 20:30:00' },
  { momentId: 4, userId: 6, content: '求配方', time: '2026-11-28 21:05:00' },
  { momentId: 5, userId: 2, content: '整理完记得分享模板', time: '2026-11-27 22:40:00' },
  { momentId: 6, userId: 3, content: '大佬带带我', time: '2026-11-26 23:30:00' },
];
const lhxInsertMomentComment = lhxDb.prepare(
  'INSERT INTO lhx_moment_comments (moment_id, user_id, content, created_at) VALUES (?, ?, ?, ?)'
);
lhxMomentComments.forEach((item) => lhxInsertMomentComment.run(item.momentId, item.userId, item.content, item.time));

const lhxStat = {
  categories: lhxDb.prepare('SELECT COUNT(*) AS n FROM lhx_categories').get().n,
  users: lhxDb.prepare('SELECT COUNT(*) AS n FROM lhx_users').get().n,
  articles: lhxDb.prepare('SELECT COUNT(*) AS n FROM lhx_articles').get().n,
  comments: lhxDb.prepare('SELECT COUNT(*) AS n FROM lhx_comments').get().n,
  favorites: lhxDb.prepare('SELECT COUNT(*) AS n FROM lhx_favorites').get().n,
  contacts: lhxDb.prepare('SELECT COUNT(*) AS n FROM lhx_contacts').get().n,
  conversations: lhxDb.prepare('SELECT COUNT(*) AS n FROM lhx_conversations').get().n,
  messages: lhxDb.prepare('SELECT COUNT(*) AS n FROM lhx_messages').get().n,
  moments: lhxDb.prepare('SELECT COUNT(*) AS n FROM lhx_moments').get().n,
};

console.log('数据库初始化完成：', lhxStat);
console.log('管理员账号 admin / lhx123456，普通账号 demo / lhx123456');
