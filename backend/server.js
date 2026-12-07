/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/server.js
 * 说明：Express 服务入口（静态资源 + RESTful 接口 + 统一错误处理）
 */
const path = require('path');
const fs = require('fs');
const express = require('express');
const { lhxInitSchema, lhxCount, LHX_DB_PATH } = require('./db');
const { lhxFail } = require('./utils/response');

// 读取 backend/.env（无第三方依赖），供大模型接口等配置使用
const LHX_ENV_FILE = path.join(__dirname, '.env');
if (fs.existsSync(LHX_ENV_FILE)) {
  fs.readFileSync(LHX_ENV_FILE, 'utf8').split(/\r?\n/).forEach((line) => {
    const matched = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (matched && process.env[matched[1]] === undefined) {
      process.env[matched[1]] = matched[2].trim().replace(/^["']|["']$/g, '');
    }
  });
}

const lhxApp = express();
const LHX_ROOT = path.join(__dirname, '..');
const LHX_PORT = Number(process.env.PORT) || 3000;

lhxInitSchema();

lhxApp.disable('x-powered-by');
lhxApp.use(express.json({ limit: '2mb' }));
lhxApp.use(express.urlencoded({ extended: false }));
lhxApp.set('json spaces', 2);

// 静态资源安全隔离：禁止直接访问后端源码、数据库与依赖目录
lhxApp.use((req, res, next) => {
  if (/^\/(backend|node_modules|\.git)(\/|$)/.test(req.path) || /^\/(package-lock\.json|\.env)/.test(req.path)) {
    return res.status(403).send('Forbidden');
  }
  return next();
});

// 接口路由
lhxApp.use('/api', require('./routes/public'));
lhxApp.use('/api', require('./routes/wechat'));
lhxApp.use('/api/user', require('./routes/user'));
lhxApp.use('/api/admin', require('./routes/admin'));
lhxApp.use('/api/ai', require('./routes/ai'));

// 未匹配的接口统一返回 JSON
lhxApp.use('/api', (req, res) => lhxFail(res, 404, `接口不存在：${req.method} ${req.originalUrl}`));

// 后台入口便捷跳转
lhxApp.get('/admin', (req, res) => res.redirect('/admin/dashboard.html'));

// 静态页面（html / css / js / images / admin）
lhxApp.use(express.static(LHX_ROOT, {
  extensions: ['html'],
  index: 'index.html',
  etag: true,
  setHeaders(res, filePath) {
    if (/\.(html|js|css)$/.test(filePath)) res.setHeader('Cache-Control', 'no-cache');
  },
}));

// 统一错误处理
lhxApp.use((error, req, res, next) => {
  console.error('[lhx-server]', error);
  if (res.headersSent) return next(error);
  return lhxFail(res, 500, '服务器内部错误');
});

const lhxArticleTotal = lhxCount('SELECT COUNT(*) FROM lhx_articles');

lhxApp.listen(LHX_PORT, () => {
  console.log('---------------------------------------------');
  console.log('微信官网模仿与微信生态资讯平台 已启动');
  console.log(`访问地址：http://localhost:${LHX_PORT}`);
  console.log(`后台入口：http://localhost:${LHX_PORT}/admin/dashboard.html`);
  console.log(`数据库：${LHX_DB_PATH}`);
  console.log(`当前文章数：${lhxArticleTotal}${lhxArticleTotal === 0 ? '（请先执行 npm run seed）' : ''}`);
  console.log('---------------------------------------------');
});
