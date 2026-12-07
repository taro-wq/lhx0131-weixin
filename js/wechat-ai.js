/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-ai.js
 * 说明：AI 助手页逻辑（模型状态、多轮对话、打字动画、演示模式提示）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const W = window.LHXW;
  const $ = (id) => document.getElementById(id);

  const AI_AVATAR = 'images/avatars/avatar-8.svg';
  const history = [];
  let busy = false;

  const SUGGESTIONS = [
    '怎么把聊天记录迁移到新电脑？',
    '微信 4.2.1 更新了什么？',
    '如何提高账号安全性？',
    '这个项目用了哪些技术？',
  ];

  function init() {
    renderWelcome();
    checkStatus();

    const input = $('wxAiInput');
    const send = $('wxAiSend');
    input.addEventListener('input', () => { send.disabled = !input.value.trim() || busy; });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        submit();
      }
    });
    send.addEventListener('click', submit);
  }

  async function checkStatus() {
    try {
      const data = await LHX.fetch('/ai/status');
      $('wxAiMode').textContent = data.mode === 'llm'
        ? `在线模型：${data.model}`
        : '演示模式：本地知识库（配置 API Key 后可调用大模型）';
    } catch {
      $('wxAiMode').textContent = '模型状态获取失败，仍可继续提问';
    }
  }

  function renderWelcome() {
    $('wxAiBody').innerHTML = `
      <div class="lhx-wx-msg">
        <img class="lhx-wx-msg__avatar" src="${LHX.asset(AI_AVATAR)}" alt="AI 助手">
        <div class="lhx-wx-msg__content">
          <span class="lhx-wx-msg__sender">AI 助手</span>
          <div class="lhx-wx-msg__bubble">你好，我是微信桌面端的 AI 助手。可以问我版本更新、账号安全、聊天记录迁移、收藏功能等问题。</div>
          <div class="lhx-wx-ai__suggest">
            ${SUGGESTIONS.map((text) => `<button type="button" data-suggest="${W.escape(text)}">${W.escape(text)}</button>`).join('')}
          </div>
        </div>
      </div>`;
    $('wxAiBody').querySelectorAll('[data-suggest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('wxAiInput').value = btn.dataset.suggest;
        $('wxAiSend').disabled = false;
        submit();
      });
    });
  }

  function userBubble(text) {
    const user = LHX.getUser() || { avatar: 'images/avatars/avatar-me.jpg' };
    return `<div class="lhx-wx-msg lhx-wx-msg--self">
      <img class="lhx-wx-msg__avatar" src="${LHX.asset(user.avatar || 'images/avatars/avatar-me.jpg')}" alt="">
      <div class="lhx-wx-msg__content">
        <div class="lhx-wx-msg__bubble lhx-wx-msg__bubble--self">${W.escape(text)}</div>
      </div>
    </div>`;
  }

  function aiBubble(text, notice) {
    return `<div class="lhx-wx-msg">
      <img class="lhx-wx-msg__avatar" src="${LHX.asset(AI_AVATAR)}" alt="AI 助手">
      <div class="lhx-wx-msg__content">
        <span class="lhx-wx-msg__sender">AI 助手${notice ? ` · ${W.escape(notice)}` : ''}</span>
        <div class="lhx-wx-msg__bubble">${W.escape(text)}</div>
      </div>
    </div>`;
  }

  function typingBubble() {
    return `<div class="lhx-wx-msg" id="wxAiTyping">
      <img class="lhx-wx-msg__avatar" src="${LHX.asset(AI_AVATAR)}" alt="AI 助手">
      <div class="lhx-wx-msg__content">
        <div class="lhx-wx-msg__bubble"><span class="lhx-wx-typing"><i></i><i></i><i></i></span></div>
      </div>
    </div>`;
  }

  function scrollBottom() {
    const box = $('wxAiBody');
    box.scrollTop = box.scrollHeight;
  }

  async function submit() {
    if (busy) return;
    const input = $('wxAiInput');
    const text = input.value.trim();
    if (!text) return;

    busy = true;
    $('wxAiSend').disabled = true;
    $('wxAiBody').insertAdjacentHTML('beforeend', userBubble(text) + typingBubble());
    scrollBottom();
    input.value = '';
    history.push({ role: 'user', content: text });

    try {
      const data = await LHX.fetch('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ messages: history.slice(-8) }),
      });
      const typing = $('wxAiTyping');
      if (typing) typing.remove();
      history.push({ role: 'assistant', content: data.answer });
      $('wxAiBody').insertAdjacentHTML('beforeend', aiBubble(data.answer, data.notice));
      if (data.mode === 'llm') $('wxAiMode').textContent = `在线模型：${data.model}`;
    } catch (error) {
      const typing = $('wxAiTyping');
      if (typing) typing.remove();
      $('wxAiBody').insertAdjacentHTML('beforeend', aiBubble(`抱歉，暂时无法回答：${error.message}`));
    } finally {
      busy = false;
      $('wxAiSend').disabled = !input.value.trim();
      scrollBottom();
      input.focus();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
