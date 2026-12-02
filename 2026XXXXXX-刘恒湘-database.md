# 数据库设计说明

> 姓名：刘恒湘　学号：2026XXXXXX　时间：2026-12-02
> 项目：微信桌面客户端模仿与制作　数据库：SQLite（`backend/db/lhx-weixin.db`）

## 一、设计概述

本项目采用路径 A（真实后端 + 真实数据库），数据库为 SQLite，共 **11 张表**，覆盖微信客户端的联系人、会话、消息、朋友圈，以及公众号资讯与后台管理。

| 分类 | 表名 | 说明 |
| --- | --- | --- |
| 用户 | `lhx_users` | 前台注册用户与管理员 |
| 内容 | `lhx_categories` | 公众号文章分类 |
| 内容 | `lhx_articles` | 公众号文章 |
| 内容 | `lhx_comments` | 文章评论 |
| 内容 | `lhx_favorites` | 文章收藏 |
| 微信 | `lhx_contacts` | 联系人、群聊、公众号/服务号 |
| 微信 | `lhx_conversations` | 会话列表 |
| 微信 | `lhx_messages` | 聊天消息 |
| 微信 | `lhx_moments` | 朋友圈动态 |
| 微信 | `lhx_moment_likes` | 朋友圈点赞 |
| 微信 | `lhx_moment_comments` | 朋友圈评论 |

## 二、实体关系

```
lhx_users 1 ──< lhx_contacts（owner_id，通讯录归属）
lhx_contacts 1 ──< lhx_conversations（contact_id）
lhx_conversations 1 ──< lhx_messages（conversation_id）
lhx_users 1 ──< lhx_moments（user_id）
lhx_moments 1 ──< lhx_moment_likes（moment_id）
lhx_moments 1 ──< lhx_moment_comments（moment_id）
lhx_users 1 ──< lhx_moment_likes / lhx_moment_comments（user_id）
lhx_categories 1 ──< lhx_articles（category_id）
lhx_articles 1 ──< lhx_comments（article_id）
lhx_articles 1 ──< lhx_favorites（article_id）
lhx_users 1 ──< lhx_comments / lhx_favorites（user_id）
```

外键均设置 `ON DELETE CASCADE`，删除用户、联系人、文章或朋友圈时会级联清理关联数据。

## 三、表结构

### 1. lhx_users 用户表

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INTEGER | PK AUTOINCREMENT | 用户 ID |
| username | TEXT | NOT NULL UNIQUE | 登录名 |
| password | TEXT | NOT NULL | `salt:hash`（scrypt） |
| nickname | TEXT | NOT NULL | 昵称 |
| email | TEXT | — | 邮箱 |
| avatar | TEXT | NOT NULL | 头像路径 |
| role | TEXT | NOT NULL DEFAULT 'user' | user / admin |
| status | INTEGER | NOT NULL DEFAULT 1 | 1 正常 / 0 禁用 |
| created_at | TEXT | NOT NULL | 创建时间 |

### 2. lhx_categories 分类表

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INTEGER | PK | 分类 ID |
| name | TEXT | NOT NULL UNIQUE | 分类名称 |
| slug | TEXT | NOT NULL UNIQUE | 英文标识 |
| description | TEXT | — | 描述 |
| sort | INTEGER | DEFAULT 0 | 排序 |

### 3. lhx_articles 公众号文章表

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INTEGER | PK | 文章 ID |
| title | TEXT | NOT NULL | 标题 |
| summary | TEXT | NOT NULL | 摘要 |
| content | TEXT | NOT NULL | 正文（HTML 片段） |
| cover | TEXT | NOT NULL | 封面路径 |
| category_id | INTEGER | FK → lhx_categories | 分类 |
| author | TEXT | NOT NULL | 作者 |
| views / likes | INTEGER | DEFAULT 0 | 阅读 / 点赞 |
| status | INTEGER | DEFAULT 1 | 1 发布 / 0 草稿 |
| created_at / updated_at | TEXT | NOT NULL | 时间 |

### 4. lhx_comments 文章评论表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 评论 ID |
| article_id | INTEGER FK | 文章 |
| user_id | INTEGER FK | 评论用户 |
| content | TEXT | 评论内容 |
| created_at | TEXT | 时间 |

### 5. lhx_favorites 文章收藏表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 收藏 ID |
| user_id | INTEGER FK | 用户 |
| article_id | INTEGER FK | 文章 |
| created_at | TEXT | 收藏时间 |

`UNIQUE(user_id, article_id)` 防止重复收藏。

### 6. lhx_contacts 联系人表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 联系人 ID |
| owner_id | INTEGER FK → lhx_users | 通讯录归属用户（演示账号 demo） |
| wechat_id | TEXT | 微信号 |
| nickname | TEXT | 昵称 |
| remark | TEXT | 备注名（优先展示） |
| avatar | TEXT | 头像 |
| kind | TEXT | person / group / official / helper |
| member_count | INTEGER | 群成员数 |
| region / signature | TEXT | 地区 / 个性签名 |
| phone / email | TEXT | 联系方式 |
| tags | TEXT | 标签，逗号分隔 |
| letter | TEXT | 拼音首字母，用于分组 |
| starred | INTEGER | 1 星标朋友 |

### 7. lhx_conversations 会话表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 会话 ID |
| owner_id | INTEGER FK | 归属用户 |
| contact_id | INTEGER FK | 联系人 |
| last_message | TEXT | 最后一条消息摘要 |
| last_time | TEXT | 最后消息时间 |
| unread | INTEGER | 未读数 |
| pinned / muted | INTEGER | 置顶 / 免打扰 |
| created_at | TEXT | 创建时间 |

`UNIQUE(owner_id, contact_id)` 保证同一联系人只有一个会话。

### 8. lhx_messages 消息表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 消息 ID |
| conversation_id | INTEGER FK | 会话 |
| sender | TEXT | me / other / system |
| sender_name / sender_avatar | TEXT | 群聊中对方昵称与头像 |
| content_type | TEXT | text / image / sticker / file / link / system |
| content | TEXT | 文本或资源路径 |
| extra | TEXT | 附加 JSON（文件名、大小、文章卡片） |
| created_at | TEXT | 发送时间 |

### 9. lhx_moments 朋友圈表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 动态 ID |
| user_id | INTEGER FK → lhx_users | 发布者 |
| content | TEXT | 文字内容 |
| images | TEXT | 图片路径，逗号分隔 |
| location | TEXT | 定位 |
| created_at | TEXT | 发布时间 |

### 10. lhx_moment_likes 朋友圈点赞表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 点赞 ID |
| moment_id | INTEGER FK | 动态 |
| user_id | INTEGER FK | 点赞用户 |
| created_at | TEXT | 时间 |

`UNIQUE(moment_id, user_id)` 保证一人一赞。

### 11. lhx_moment_comments 朋友圈评论表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 评论 ID |
| moment_id | INTEGER FK | 动态 |
| user_id | INTEGER FK | 评论用户 |
| content | TEXT | 评论内容 |
| created_at | TEXT | 时间 |

## 四、索引设计

| 索引 | 字段 | 用途 |
| --- | --- | --- |
| idx_lhx_articles_category | category_id | 分类筛选 |
| idx_lhx_articles_created | created_at | 时间排序 |
| idx_lhx_contacts_owner | owner_id, letter | 通讯录分组 |
| idx_lhx_conv_owner | owner_id, last_time | 会话列表排序 |
| idx_lhx_msg_conv | conversation_id, created_at | 聊天记录分页 |
| idx_lhx_moments_created | created_at | 朋友圈时间线 |

## 五、测试数据

`npm run reset` 会重建表并写入：

| 数据 | 数量 |
| --- | --- |
| 分类 | 4 |
| 用户 | 6 |
| 公众号文章 | 20 |
| 文章评论 | 14 |
| 文章收藏 | 5 |
| 联系人（含群聊与服务号） | 15 |
| 会话 | 10 |
| 聊天消息 | 41 |
| 朋友圈 | 6（含点赞与评论） |

建表与数据导出见 `2026XXXXXX-刘恒湘.sql`。
