/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/routes/ai.js
 * 说明：LLM 调用接口（后端代理，密钥不下发前端）
 *       已配置 LHX_AI_API_KEY 时调用 OpenAI 兼容接口；未配置时进入本地知识库演示模式
 */
const express = require('express');
const { lhxOk, lhxFail, lhxStr } = require('../utils/response');

const router = express.Router();

const LHX_AI_KEY = process.env.LHX_AI_API_KEY || '';
const LHX_AI_BASE = (process.env.LHX_AI_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/$/, '');
const LHX_AI_MODEL = process.env.LHX_AI_MODEL || 'qwen-plus';

const LHX_SYSTEM_PROMPT = `你是「微信官网」站内的智能助手，负责解答用户关于微信产品功能、版本更新、账号安全、下载安装以及本站内容的问题。
要求：用简体中文回答，语气友好专业；回答控制在 200 字以内；不确定的信息不要编造，可引导用户前往「帮助与反馈」或站内资讯页。`;

/** 未配置密钥时的本地知识库回答，保证功能可演示 */
function lhxDemoAnswer(question) {
  const lhxRules = [
    { test: /(下载|安装|版本|windows|mac|电脑版)/i, answer: '可在本站「下载」页选择 Windows、macOS、Android 或 iOS 版本。桌面端安装包分为 64 位与 32 位，建议优先选择 64 位；安装前请确认磁盘剩余空间充足。' },
    { test: /(密码|账号|登录|注册|安全)/, answer: '账号安全建议：每季度在「设置 - 账号与安全 - 登录设备管理」中检查登录设备；不要在第三方页面输入验证码；密码建议 6-20 位并同时包含字母与数字，且不要与其他平台复用。' },
    { test: /(收藏|个人中心|我的)/, answer: '登录后可在「个人中心」查看我的收藏与我的评论。在资讯详情页点击收藏按钮即可加入收藏，收藏数据保存在数据库中，换设备登录同样可见。' },
    { test: /(更新|4\.2|新版本|更新日志)/, answer: '最近的版本是微信 4.2.1（Windows / Mac），主要优化了聊天记录检索速度与截图编辑体验；微信输入法 4.0.1 新增了一键润色与剪贴板同步。完整说明见「资讯 - 更新日志」。' },
    { test: /(支付|转账|诈骗|骗)/, answer: '微信支付场景中，官方客服不会主动索要验证码、密码或要求转账；退款会原路返回，不需要提供银行卡信息。遇到可疑情况请保留聊天记录与转账凭证，并在微信内投诉或拨打 110。' },
    { test: /(小程序|公众号|视频号|生态)/, answer: '微信生态包含公众号、小程序、视频号、微信支付与开放平台等能力。小程序适合线下服务入口，公众号适合内容沉淀，视频号承担内容与直播电商场景，三者可以通过统一账号体系打通。' },
    { test: /(清理|存储|空间|记录迁移|备份)/, answer: '在「设置 - 通用 - 存储空间」中可按聊天对象查看占用，优先清理大文件与视频；小程序缓存可在对应面板单独清理。清理前建议先通过电脑端完成一次聊天记录备份。' },
    { test: /(你好|hi|hello|在吗)/i, answer: '你好，我是微信官网智能助手。你可以问我版本更新、下载安装、账号安全、收藏功能或微信生态相关的问题。' },
    { test: /(项目|网站|技术|前端)/, answer: '本站是《高级网页设计I》三级项目作品，前端使用原生 HTML5 + CSS3 + JavaScript，后端使用 Node.js + Express + SQLite，包含资讯列表、详情、搜索、登录注册、收藏评论与后台管理等模块。' },
  ];
  const lhxHit = lhxRules.find((item) => item.test.test(question));
  if (lhxHit) return lhxHit.answer;
  return '我暂时没有找到完全匹配的答案。你可以换个说法，或前往「资讯」页查看更新日志、产品动态与使用技巧；也可以到「帮助与反馈」提交问题。';
}

function lhxCleanMessages(body) {
  const lhxRaw = Array.isArray(body.messages) ? body.messages : [];
  return lhxRaw
    .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
    .slice(-8)
    .map((item) => ({ role: item.role, content: item.content.trim().slice(0, 1000) }))
    .filter((item) => item.content);
}

// AI 服务状态：前端据此提示「在线模型 / 演示模式」
router.get('/status', (req, res) => {
  return lhxOk(res, { mode: LHX_AI_KEY ? 'llm' : 'demo', model: LHX_AI_KEY ? LHX_AI_MODEL : '本地知识库' });
});

// 对话接口
router.post('/chat', async (req, res) => {
  const lhxMessages = lhxCleanMessages(req.body);
  const lhxQuestion = lhxStr(req.body.question, 1000);
  if (lhxMessages.length === 0 && !lhxQuestion) return lhxFail(res, 400, '请输入问题');

  const lhxFinalMessages = lhxMessages.length > 0
    ? lhxMessages
    : [{ role: 'user', content: lhxQuestion }];

  // 未配置密钥：本地知识库演示模式
  if (!LHX_AI_KEY) {
    const lhxAnswer = lhxDemoAnswer(lhxFinalMessages[lhxFinalMessages.length - 1].content);
    await new Promise((resolve) => setTimeout(resolve, 350));
    return lhxOk(res, { answer: lhxAnswer, mode: 'demo', model: '本地知识库' });
  }

  // 已配置密钥：后端代理调用大模型（OpenAI 兼容接口）
  const lhxController = new AbortController();
  const lhxTimer = setTimeout(() => lhxController.abort(), 25000);
  try {
    const lhxResponse = await fetch(`${LHX_AI_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LHX_AI_KEY}`,
      },
      body: JSON.stringify({
        model: LHX_AI_MODEL,
        temperature: 0.5,
        max_tokens: 600,
        messages: [{ role: 'system', content: LHX_SYSTEM_PROMPT }, ...lhxFinalMessages],
      }),
      signal: lhxController.signal,
    });

    if (!lhxResponse.ok) throw new Error(`大模型返回 ${lhxResponse.status}`);
    const lhxJson = await lhxResponse.json();
    const lhxAnswer = lhxJson?.choices?.[0]?.message?.content?.trim();
    if (!lhxAnswer) throw new Error('大模型返回内容为空');

    return lhxOk(res, { answer: lhxAnswer, mode: 'llm', model: LHX_AI_MODEL });
  } catch (error) {
    const lhxAnswer = lhxDemoAnswer(lhxFinalMessages[lhxFinalMessages.length - 1].content);
    return lhxOk(res, {
      answer: lhxAnswer,
      mode: 'demo-fallback',
      model: '本地知识库',
      notice: `大模型调用失败（${error.name === 'AbortError' ? '请求超时' : error.message}），已切换为演示模式`,
    });
  } finally {
    clearTimeout(lhxTimer);
  }
});

module.exports = router;
