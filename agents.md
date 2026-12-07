# agents.md — 项目规则（微信桌面客户端模仿与制作）

> 本文件约定本项目的命名、目录、代码风格与协作规则，开发全程遵守。
> 给定题目：微信（还原 Windows 桌面客户端三栏界面 + 公众号资讯 + 后台管理）。

## 1. 项目信息

| 项 | 内容 |
| --- | --- |
| 课程 | 高级网页设计I（三级项目） |
| 给定题目 | 微信（桌面客户端界面模仿 + 微信生态资讯） |
| 姓名 / 学号 | 刘恒湘 / 24001010131 |
| 前端 | 原生 HTML5 + CSS3 + JavaScript（ES6+），PC 端 |
| 后端 | Node.js + Express（路径 A：真实后端 + SQLite 真实数据库） |
| 允许库 | 仅 ECharts（本地文件），禁止 Vue/React/jQuery/Bootstrap/UI 框架/CDN |

## 2. 命名约定（统一以本人姓名缩写 `lhx` 开头）

| 类型 | 规则 | 示例 |
| --- | --- | --- |
| 微信界面组件类名 | `.lhx-wx-` + BEM | `.lhx-wx-app`、`.lhx-wx-conv`、`.lhx-wx-msg__bubble` |
| 后台与通用类名 | `.lhx-` + BEM | `.lhx-admin`、`.lhx-table`、`.lhx-btn` |
| CSS 变量 | `--lhx-` / `--lhx-wx-` 前缀 | `--lhx-green`、`--lhx-wx-green` |
| JS 全局命名空间 | `LHX` / `LHXW` | `LHX.fetch`、`LHXW.rail` |
| JS 变量/函数 | 小驼峰，业务函数 `lhx` 前缀 | `lhxLoadList`、`lhxOpenEditor` |
| JS 常量 | 大写下划线，`LHX_` 前缀 | `LHX_TOKEN_KEY` |
| 数据库表 | `lhx_` 前缀 + 小写下划线 | `lhx_contacts`、`lhx_messages` |
| 数据库字段 | 小写下划线 | `contact_id`、`created_at` |
| 文件/目录 | 全英文小写，中划线或下划线 | `moment-detail.html`、`wechat-chat.js` |
| CSS 主文件 | 本人姓名全拼 | `css/liuhengxiang.css`（基础与后台） |

## 3. 目录约定

```
lhx-weixin/
├── index.html              聊天主界面（会话列表 + 聊天窗口）
├── chat.html               聊天详情页（?id= 指定会话）
├── contacts.html           通讯录列表
├── contact.html            联系人资料页（?id=）
├── moments.html            朋友圈时间线（列表页）
├── moment-detail.html      朋友圈详情页（?id=）
├── discover.html           发现页
├── favorites.html          我的收藏
├── search.html             全局搜索（?kw=）
├── news.html               公众号文章列表
├── detail.html             公众号文章详情（?id=）
├── ai.html                 AI 助手（LLM 调用）
├── login.html / register.html / profile.html
├── admin/                  后台管理（仪表盘、资讯、分类、用户、评论、联系人）
├── css/                    liuhengxiang.css（基础/后台）+ wechat.css（客户端界面）
├── js/                     公共脚本 + 各页面脚本 + lib/echarts.min.js
├── images/                 covers / moments / icons / avatars，全部本地
├── backend/                Express 服务、路由、鉴权、SQLite
│   ├── server.js
│   ├── db.js / schema.sql / seed.js
│   ├── routes/             public.js / wechat.js / user.js / admin.js / ai.js
│   └── utils/              auth.js / captcha.js / response.js
├── docs/                   截图、接口与数据库文档、提示词记录
├── agents.md
└── README.md
```

## 4. 代码风格

1. 每个文件头部注释必须包含：姓名、学号、时间、文件说明。
2. HTML 使用语义化标签（`header/nav/main/section/article/footer`），`<html lang="zh-CN">`，全站设置 `viewport`。
3. CSS 使用 Flex/Grid 布局，不使用 float；三栏宽度固定，适配 1280px 及以上桌面。
4. JS 使用 ES6+：`const/let`、箭头函数、模板字符串、`async/await`、可选链；不使用 `var`。
5. 所有 DOM 事件使用 `addEventListener` 绑定，禁止行内 `onclick`。
6. 缩进 2 空格；字符串统一单引号；语句结尾加分号。
7. 所有网络请求统一走 `js/common.js` 的 `LHX.fetch`，由它附带 token 并统一处理 `code !== 0` 与 401。

## 5. 接口约定

- 统一响应：`{ "code": 0, "message": "ok", "data": ... }`；失败 `code` 非 0（401 未登录、403 无权限、404 不存在、500 服务异常）。
- 风格接近 RESTful：资源名复数，`GET /api/conversations/:id/messages`。
- 分页参数 `page`（从 1 开始）、`size`；分页响应 `{ total, page, size, list }`。
- 需要登录的接口统一 `Authorization: Bearer <token>`；后台接口还要求 `role = admin`。
- 密码使用 `crypto.scrypt` 加盐哈希存储，禁止明文；登录需图形验证码。

## 6. Git 提交规范（Conventional Commits）

```
feat: 新增聊天窗口消息发送
fix: 修复会话时间显示时区错误
docs: 补充微信客户端接口文档
style: 调整聊天气泡圆角
refactor: 抽取微信公共外壳脚本
chore: 初始化项目
```

- 每完成一个可运行功能提交一次，禁止最后一次性 push。
- 不提交 `node_modules/`、`.env`、数据库临时文件。
