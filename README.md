# 微信桌面客户端模仿与制作

《高级网页设计I》三级项目（给定题目：微信）：使用原生 HTML5 + CSS3 + JavaScript 还原微信 Windows 桌面客户端的三栏界面，配套 Express + SQLite 真实后端、后台管理与 AI 助手。

## 一、项目概况

| 项 | 内容 |
| --- | --- |
| 给定题目 | 微信（桌面客户端界面模仿 + 公众号资讯） |
| 端 | PC 端 |
| 后端路径 | 路径 A：Node.js + Express + SQLite |
| 前台页面 | 15 个 |
| 后台页面 | 6 个（仪表盘 + 5 个实体管理） |
| 数据库 | 11 张表，测试数据由 `backend/seed.js` 生成 |
| 账号 | 管理员 `admin / lhx123456`，普通用户 `demo / lhx123456` |

## 二、技术栈

- 前端：原生 HTML5、CSS3（Flex/Grid、transition、animation）、ES6+ JavaScript、fetch
- 图表：本地 ECharts（`js/lib/echarts.min.js`）
- 后端：Node.js 26、Express 4、`node:sqlite`（`DatabaseSync`，无原生依赖）
- 鉴权：`crypto.scrypt` 加盐密码 + HMAC-SHA256 Token + 图形验证码
- 资源：头像、群头像、朋友圈配图、图标全部为本地 SVG，无任何 CDN

## 三、前台页面

| 页面 | 说明 |
| --- | --- |
| `index.html` | 聊天主界面：左侧功能栏 + 会话列表 + 聊天窗口，可发送消息 |
| `chat.html?id=` | 聊天详情页，按 id 打开指定会话 |
| `contacts.html` | 通讯录：首字母分组、搜索、右侧资料卡 |
| `contact.html?id=` | 联系人详细资料 |
| `moments.html` | 朋友圈时间线：图片网格、点赞、评论 |
| `moment-detail.html?id=` | 朋友圈详情 |
| `discover.html` | 发现页：朋友圈、视频号、搜一搜、游戏、小程序（后三者为界面演示） |
| `favorites.html` | 我的收藏（登录后） |
| `search.html?kw=` | 搜一搜：联系人 / 聊天记录 / 公众号文章 |
| `news.html` | 公众号文章列表（分类筛选、分页加载） |
| `detail.html?id=` | 公众号文章详情（收藏、评论） |
| `ai.html` | AI 助手（大模型接口 + 本地演示模式） |
| `login.html` / `register.html` | 登录 / 注册（图形验证码） |
| `profile.html` | 个人中心：资料修改、收藏与评论统计 |

## 四、后台管理

`/admin/dashboard.html`：仪表盘（ECharts 折线图、环形图、Top5 榜单）

实体管理：资讯、分类、用户、评论、联系人，均支持增删改查、搜索与分页。

## 五、本地运行

```bash
npm install          # 安装 Express 等依赖
npm run reset        # 重建数据库并写入测试数据
npm start            # 启动服务，默认 http://localhost:3000
```

- 前台入口：<http://localhost:3000/index.html>
- 后台入口：<http://localhost:3000/admin/dashboard.html>
- 修改代码后可用 `npm run dev` 自动重启。

## 六、接口概览

统一响应 `{ code, message, data }`，需要登录的接口携带 `Authorization: Bearer <token>`。

| 模块 | 方法与路径 | 说明 |
| --- | --- | --- |
| 通讯录 | `GET /api/contacts?kw=` | 联系人 / 群聊列表 |
| 通讯录 | `GET /api/contacts/:id` | 联系人详情 |
| 会话 | `GET /api/conversations` | 会话列表与未读数 |
| 会话 | `POST /api/conversations` | 按联系人开启会话 |
| 聊天 | `GET /api/conversations/:id/messages` | 聊天记录（before 分页） |
| 聊天 | `POST /api/conversations/:id/messages` | 发送消息（需登录） |
| 聊天 | `POST /api/conversations/:id/read` | 清除未读 |
| 朋友圈 | `GET /api/moments` | 朋友圈列表 |
| 朋友圈 | `GET /api/moments/:id` | 朋友圈详情 |
| 朋友圈 | `POST /api/moments/:id/like` | 点赞 / 取消（需登录） |
| 朋友圈 | `POST /api/moments/:id/comments` | 评论（需登录） |
| 搜索 | `GET /api/search?kw=` | 联系人 + 聊天 + 文章 |
| 文章 | `GET /api/articles`、`/api/articles/:id` | 列表、详情 |
| 用户 | `POST /api/user/login`、`/api/user/register` | 登录、注册 |
| 后台 | `/api/admin/contacts` 等 | 需管理员 Token |

完整清单见 `docs/` 下的接口文档。

## 七、文档与截图

- `24001010131-刘恒湘-项目报告.docx` / `.pdf`：三级项目报告（含全部截图）
- `24001010131-刘恒湘-interface.md`：接口文档
- `24001010131-刘恒湘-database.md`：数据库设计
- `24001010131-刘恒湘-prompt.md`：AI 提示词记录
- `24001010131-刘恒湘.sql`：建表与测试数据
- `docs/screenshots/`：25 张页面与佐证截图（含 GitHub 仓库、提交记录、接口返回）
- GitHub 仓库：<https://github.com/taro-wq/lhx0131-weixin>

## 八、说明

- 本项目仅用于课程学习与界面还原，不涉及微信官方源码与商业素材。
- 扫码登录、语音 / 视频通话等入口为界面演示，账号登录、消息、点赞、评论、收藏均为真实接口与数据库操作。
