# 接口文档

> 姓名：刘恒湘　学号：2026XXXXXX　时间：2026-12-02
> 项目：微信桌面客户端模仿与制作　服务地址：`http://localhost:3000`

## 一、通用约定

- 响应格式统一：`{ "code": 0, "message": "ok", "data": ... }`
- 业务错误 `code` 非 0：`400` 参数错误、`401` 未登录、`403` 无权限、`404` 不存在、`409` 冲突、`500` 服务异常
- 登录接口返回 Token，后续请求携带：`Authorization: Bearer <token>`
- 分页参数 `page`（从 1 开始）、`size`；分页响应 `{ total, page, size, list }`
- 时间格式 `YYYY-MM-DD HH:mm:ss`（服务器本地时间）

### 登录示例

```http
POST /api/user/login
Content-Type: application/json

{ "username": "demo", "password": "lhx123456", "captchaId": "...", "captchaCode": "A1B2" }
```

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJpZCI6MiwidXNlcm5hbWUiOiJkZW1vIiwi...",
    "user": { "id": 2, "username": "demo", "nickname": "演示用户", "role": "user", "avatar": "images/avatars/avatar-2.svg" }
  }
}
```

## 二、微信客户端接口

| # | 方法 | 路径 | 鉴权 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/contacts?kw=` | 否 | 通讯录列表，按星标与首字母排序 |
| 2 | GET | `/api/contacts/:id` | 否 | 联系人详情 + 共同群聊 |
| 3 | GET | `/api/conversations` | 否 | 会话列表 + 总未读数 |
| 4 | POST | `/api/conversations` | 否 | 按 `contactId` 打开 / 创建会话 |
| 5 | GET | `/api/conversations/:id` | 否 | 会话与联系人信息 |
| 6 | GET | `/api/conversations/:id/messages?before=&limit=` | 否 | 聊天记录，按 id 向前分页 |
| 7 | POST | `/api/conversations/:id/messages` | 是 | 发送消息 |
| 8 | POST | `/api/conversations/:id/read` | 是 | 清除未读 |
| 9 | GET | `/api/moments?page=&size=` | 否 | 朋友圈列表（含点赞、评论） |
| 10 | GET | `/api/moments/:id` | 否 | 朋友圈详情 |
| 11 | POST | `/api/moments/:id/like` | 是 | 点赞 / 取消点赞 |
| 12 | GET | `/api/moments/:id/comments` | 否 | 朋友圈评论列表 |
| 13 | POST | `/api/moments/:id/comments` | 是 | 发表评论 |
| 14 | GET | `/api/search?kw=` | 否 | 联系人 + 聊天记录 + 文章 |
| 15 | GET | `/api/stats/wechat` | 否 | 客户端统计（联系人/会话/消息/未读） |

### 发送消息示例

```http
POST /api/conversations/1/messages
Authorization: Bearer <token>
Content-Type: application/json

{ "content": "晚上一起吃饭吗", "type": "text" }
```

```json
{
  "code": 0,
  "message": "发送成功",
  "data": {
    "id": 42,
    "sender": "me",
    "senderName": "演示用户",
    "senderAvatar": "images/avatars/avatar-2.svg",
    "type": "text",
    "content": "晚上一起吃饭吗",
    "extra": null,
    "createdAt": "2026-12-02 18:30:00",
    "timeText": "18:30"
  }
}
```

## 三、公众号与内容接口

| # | 方法 | 路径 | 鉴权 | 说明 |
| --- | --- | --- | --- | --- |
| 16 | GET | `/api/categories` | 否 | 分类列表 |
| 17 | GET | `/api/articles?page=&size=&categoryId=` | 否 | 文章分页列表 |
| 18 | GET | `/api/articles/:id` | 否 | 文章详情（阅读量 +1） |
| 19 | GET | `/api/articles/search?kw=&page=&size=` | 否 | 文章搜索 |
| 20 | GET | `/api/articles/:id/related` | 否 | 相关推荐 |
| 21 | GET | `/api/articles/:id/comments` | 否 | 文章评论列表 |
| 22 | POST | `/api/articles/:id/comments` | 是 | 发表文章评论 |
| 23 | GET | `/api/stats/site` | 否 | 站点统计 |
| 24 | GET | `/api/captcha` | 否 | 生成图形验证码（SVG） |

## 四、用户接口

| # | 方法 | 路径 | 鉴权 | 说明 |
| --- | --- | --- | --- | --- |
| 25 | POST | `/api/user/register` | 否 | 注册（需验证码），返回 Token |
| 26 | POST | `/api/user/login` | 否 | 登录（需验证码） |
| 27 | GET | `/api/user/profile` | 是 | 个人资料与统计 |
| 28 | PUT | `/api/user/profile` | 是 | 修改昵称、邮箱、头像 |
| 29 | GET | `/api/user/favorites` | 是 | 收藏的文章 |
| 30 | POST | `/api/user/favorites` | 是 | 收藏文章 `{ articleId }` |
| 31 | DELETE | `/api/user/favorites/:articleId` | 是 | 取消收藏 |
| 32 | GET | `/api/user/comments` | 是 | 我的评论 |

## 五、后台管理接口（均需管理员 Token）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/admin/stat/overview` | 仪表盘统计、分类分布、近 7 天趋势、Top5 |
| GET/POST | `/api/admin/articles` | 文章列表 / 新增 |
| GET/PUT/DELETE | `/api/admin/articles/:id` | 文章详情 / 修改 / 删除 |
| GET/POST | `/api/admin/categories` | 分类列表 / 新增 |
| PUT/DELETE | `/api/admin/categories/:id` | 修改 / 删除分类 |
| GET/POST | `/api/admin/users` | 用户列表 / 新增 |
| PUT/DELETE | `/api/admin/users/:id` | 修改 / 删除用户 |
| GET/POST | `/api/admin/comments` | 评论列表 / 新增 |
| PUT/DELETE | `/api/admin/comments/:id` | 修改 / 删除评论 |
| GET/POST | `/api/admin/contacts` | 联系人列表 / 新增 |
| PUT/DELETE | `/api/admin/contacts/:id` | 修改 / 删除联系人 |

## 六、AI 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/ai/status` | 返回当前模式（llm / demo）与模型名 |
| POST | `/api/ai/chat` | 传入 `{ messages: [{ role, content }] }`，返回 `{ answer, mode, model, notice }` |

未配置 `LHX_AI_API_KEY` 时使用本地知识库演示模式；配置后调用 OpenAI 兼容接口，失败自动回退演示模式并在 `notice` 中说明。

## 七、错误示例

```json
{ "code": 401, "message": "登录已失效，请重新登录", "data": null }
```

```json
{ "code": 403, "message": "需要管理员权限", "data": null }
```

```json
{ "code": 404, "message": "会话不存在", "data": null }
```
