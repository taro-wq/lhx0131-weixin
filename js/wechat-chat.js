/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-chat.js
 * 说明：聊天主界面逻辑（会话列表、会话切换、聊天记录渲染、发送消息、表情面板）
 *       同时被 index.html 与 chat.html 复用
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const W = window.LHXW;
  const pageFile = location.pathname.split('/').pop() || 'index.html';

  let conversations = [];
  let activeMessages = [];
  let activeId = 0;
  let activeContact = null;
  let selfAvatar = 'images/avatars/avatar-me.jpg';

  const $ = (id) => document.getElementById(id);

  function init() {
    $('wxEmojiPanel').innerHTML = W.emojiPanelHtml();
    bindEvents();
    loadConversations();
  }

  async function loadConversations() {
    try {
      const data = await LHX.fetch('/conversations');
      conversations = data.list;
      const wanted = Number(new URLSearchParams(location.search).get('id'));
      const target = conversations.find((item) => item.id === wanted) || conversations[0];
      renderList();
      updateRailBadge(data.unread);
      if (target) openConversation(target.id, false);
      else renderEmptyChat('暂无会话', '点击左侧加号发起一段新的聊天');
    } catch (error) {
      $('wxConvList').innerHTML = W.emptyHtml('无法加载会话', error.message);
      renderEmptyChat('无法加载聊天', '请确认后端服务已启动');
    }
  }

  function updateRailBadge(unread) {
    const badge = $('wxRailUnread');
    if (!badge) return;
    if (unread > 0) {
      badge.textContent = unread > 99 ? '99+' : String(unread);
      badge.classList.remove('lhx-wx-hidden');
    } else {
      badge.classList.add('lhx-wx-hidden');
    }
  }

  function renderList() {
    const keyword = $('wxConvSearch').value.trim();
    const list = keyword
      ? conversations.filter((item) => item.name.includes(keyword) || String(item.lastMessage || '').includes(keyword))
      : conversations;
    const box = $('wxConvList');
    box.innerHTML = list.length
      ? list.map((item) => W.conversationHtml(item, activeId)).join('')
      : W.emptyHtml('未找到相关聊天', '试试其他关键词');
    box.querySelectorAll('[data-conv]').forEach((el) => {
      el.addEventListener('click', () => openConversation(Number(el.dataset.conv), true));
    });
  }

  function renderEmptyChat(title, desc) {
    $('wxChatHead').innerHTML = `<div class="lhx-wx-chat__title">微信</div>`;
    $('wxChatBody').innerHTML = `
      <div class="lhx-wx-chat-empty">
        ${W.icon('chat')}
        <b>${W.escape(title)}</b>
        <span>${W.escape(desc || '')}</span>
      </div>`;
  }

  async function openConversation(id, updateUrl) {
    activeId = id;
    renderList();
    try {
      const [detail, messageData] = await Promise.all([
        LHX.fetch(`/conversations/${id}`),
        LHX.fetch(`/conversations/${id}/messages?limit=60`),
      ]);
      activeContact = detail.contact;
      activeMessages = messageData.list;
      togglePayMode(activeContact);
      const user = LHX.getUser();
      selfAvatar = (user && user.avatar) || 'images/avatars/avatar-me.jpg';

      renderHead(detail);
      renderMessages(messageData.list);
      if (updateUrl) history.replaceState(null, '', `${pageFile}?id=${id}`);
      scrollToBottom();
      markRead(id);
      $('wxInput').focus();
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  }

  function markRead(id) {
    const conv = conversations.find((item) => item.id === id);
    if (conv) {
      conv.unread = 0;
      renderList();
    }
    const total = conversations.reduce((sum, item) => sum + (item.unread || 0), 0);
    updateRailBadge(total);
    if (!LHX.getToken()) return;
    LHX.fetch(`/conversations/${id}/read`, { method: 'POST' })
      .then(() => W.refreshUnread())
      .catch(() => {});
  }

  function renderHead(detail) {
    const contact = detail.contact;
    const name = contact.kind === 'group' ? contact.nickname : (contact.remark || contact.nickname);
    const sub = contact.kind === 'group' ? `(${contact.memberCount})` : '';
    $('wxChatHead').innerHTML = `
      <div class="lhx-wx-chat__title">${W.escape(name)}${sub ? `<span class="lhx-wx-chat__sub">${W.escape(sub)}</span>` : ''}</div>
      <div class="lhx-wx-chat__tools">
        <button class="lhx-wx-chat__tool" type="button" data-call="voice" title="语音通话">${W.icon('phone')}</button>
        <button class="lhx-wx-chat__tool" type="button" data-call="video" title="视频通话">${W.icon('video')}</button>
        <button class="lhx-wx-chat__tool" type="button" data-call="more" title="聊天信息">${W.icon('more')}</button>
      </div>`;
    $('wxChatHead').querySelectorAll('[data-call]').forEach((btn) => {
      btn.addEventListener('click', () => LHX.toast('语音 / 视频通话为界面演示功能'));
    });
  }

  function togglePayMode(contact) {
    const isPay = !!contact && (contact.wechatId === 'wxpay' || contact.nickname === '微信支付');
    const chat = $('wxChat');
    const paybar = $('wxPayBar');
    const composer = document.querySelector('.lhx-wx-composer');
    if (chat) chat.classList.toggle('is-pay', isPay);
    if (paybar) paybar.classList.toggle('lhx-wx-hidden', !isPay);
    if (composer) composer.classList.toggle('lhx-wx-hidden', isPay);
    if (isPay) $('wxEmojiPanel').classList.remove('is-open');
  }

  function payRowsHtml(rows) {
    return (rows || []).map((row) => `
      <div class="lhx-wx-pay-card__row">
        <span class="lhx-wx-pay-card__label">${W.escape(row.label || '')}</span>
        <span class="lhx-wx-pay-card__value">${W.escape(row.value || '')}</span>
      </div>`).join('');
  }

  function payLinksHtml(links) {
    return (links || []).map((link) => {
      const item = typeof link === 'string' ? { text: link } : link;
      const desc = item.desc ? `<small>${W.escape(item.desc)}</small>` : '';
      return `<div class="lhx-wx-pay-card__link">
        <span class="lhx-wx-pay-card__link-text">${W.escape(item.text || '')}${desc}</span>
        <span class="lhx-wx-pay-card__chevron">›</span>
      </div>`;
    }).join('');
  }

  function payCardHtml(message) {
    const extra = message.extra || {};
    const rows = payRowsHtml(extra.rows);
    const links = payLinksHtml(extra.links);
    const tip = extra.tip ? `<div class="lhx-wx-pay-card__tip">${W.escape(extra.tip)}</div>` : '';

    if (message.type === 'pay-receipt') {
      const merchant = extra.merchant || '';
      const initial = merchant.slice(0, 1) || '收';
      return `<div class="lhx-wx-pay-msg">
        <div class="lhx-wx-pay-card">
          <div class="lhx-wx-pay-card__merchant">
            <span class="lhx-wx-pay-icon lhx-wx-pay-icon--orange">${W.escape(initial)}</span>
            <span>${W.escape(merchant)}</span>
          </div>
          <div class="lhx-wx-pay-card__amount">
            <span>${W.escape(extra.payMethod || '')}</span>
            <strong>¥${W.escape(extra.amount || '0.00')}</strong>
          </div>
          ${rows}
          ${links}
        </div>
      </div>`;
    }

    if (message.type === 'pay-service') {
      const head = extra.app
        ? `<div class="lhx-wx-pay-card__head">
             <span class="lhx-wx-pay-icon lhx-wx-pay-icon--green">${W.sprite('spark')}</span>
             <span>${W.escape(extra.app)}</span>
           </div>`
        : '';
      const title = extra.title ? `<div class="lhx-wx-pay-card__title">${W.escape(extra.title)}</div>` : '';
      const score = extra.score
        ? `<div class="lhx-wx-pay-card__row lhx-wx-pay-card__row--link">
             <span class="lhx-wx-pay-card__label">我的微信支付分</span>
             <span class="lhx-wx-pay-card__value lhx-wx-pay-card__value--right">${W.escape(extra.score)} ›</span>
           </div>`
        : '';
      return `<div class="lhx-wx-pay-msg"><div class="lhx-wx-pay-card">${head}${title}${rows}${links}${score}</div></div>`;
    }

    return `<div class="lhx-wx-pay-msg"><div class="lhx-wx-pay-card">${rows}${tip}${links}</div></div>`;
  }

  function messageHtml(message) {
    if (String(message.type || '').indexOf('pay-') === 0) return payCardHtml(message);
    const isSelf = message.sender === 'me';
    const avatar = isSelf
      ? selfAvatar
      : (message.senderAvatar || (activeContact && activeContact.avatar) || 'images/avatars/avatar-2.svg');
    const showSender = !isSelf && activeContact && activeContact.kind === 'group' && message.senderName;
    const senderRow = showSender ? `<span class="lhx-wx-msg__sender">${W.escape(message.senderName)}</span>` : '';

    let body = '';
    if (message.type === 'image') {
      body = `<div class="lhx-wx-msg__image"><img src="${LHX.asset(message.content)}" alt="图片消息" data-zoom></div>`;
    } else if (message.type === 'sticker') {
      body = `<div class="lhx-wx-msg__sticker"><img src="${LHX.asset(message.content)}" alt="表情" data-zoom></div>`;
    } else if (message.type === 'file') {
      const extra = message.extra || {};
      body = `<div class="lhx-wx-file">
        <span class="lhx-wx-file__icon">${W.icon('file')}</span>
        <span>
          <span class="lhx-wx-file__name">${W.escape(extra.name || message.content)}</span>
          <span class="lhx-wx-file__size">${W.escape(extra.size || '')}</span>
        </span>
      </div>`;
    } else if (message.type === 'link') {
      const extra = message.extra || {};
      body = `<a class="lhx-wx-card" href="detail.html?id=${extra.articleId || ''}">
        <div class="lhx-wx-card__cover"><img src="${LHX.asset(extra.cover || 'images/covers/cover-1.svg')}" alt=""></div>
        <div class="lhx-wx-card__body">
          <div class="lhx-wx-card__title">${W.escape(extra.title || message.content)}</div>
          <div class="lhx-wx-card__desc">${W.escape(extra.summary || '')}</div>
        </div>
      </a>`;
    } else if (message.type === 'system') {
      return `<div class="lhx-wx-msg__time-sep">${W.escape(message.content)}</div>`;
    } else {
      body = `<div class="lhx-wx-msg__bubble${isSelf ? ' lhx-wx-msg__bubble--self' : ''}">${W.escape(message.content)}</div>`;
    }

    return `<div class="lhx-wx-msg${isSelf ? ' lhx-wx-msg--self' : ''}">
      <img class="lhx-wx-msg__avatar" src="${LHX.asset(avatar)}" alt="">
      <div class="lhx-wx-msg__content">${senderRow}${body}</div>
    </div>`;
  }

  function renderMessages(list) {
    const box = $('wxChatBody');
    if (!list.length) {
      box.innerHTML = '<div class="lhx-wx-empty">还没有聊天记录，打个招呼吧</div>';
      return;
    }
    let html = '';
    let prevTime = null;
    list.forEach((message) => {
      if (W.needSeparator(prevTime, message.createdAt)) {
        html += `<div class="lhx-wx-msg__time-sep">${W.escape(W.timeLabel(message.createdAt))}</div>`;
      }
      prevTime = message.createdAt;
      html += messageHtml(message);
    });
    box.innerHTML = html;
  }

  function appendMessage(message) {
    const box = $('wxChatBody');
    if (box.querySelector('.lhx-wx-empty')) box.innerHTML = '';
    const prev = activeMessages[activeMessages.length - 1];
    if (W.needSeparator(prev && prev.createdAt, message.createdAt)) {
      box.insertAdjacentHTML('beforeend', `<div class="lhx-wx-msg__time-sep">${W.escape(W.timeLabel(message.createdAt))}</div>`);
    }
    box.insertAdjacentHTML('beforeend', messageHtml(message));
    activeMessages.push(message);
    scrollToBottom();
  }

  function scrollToBottom() {
    const box = $('wxChatBody');
    box.scrollTop = box.scrollHeight;
    box.querySelectorAll('img').forEach((img) => {
      if (!img.complete) {
        img.addEventListener('load', () => { box.scrollTop = box.scrollHeight; }, { once: true });
      }
    });
    setTimeout(() => { box.scrollTop = box.scrollHeight; }, 180);
  }

  function bindEvents() {
    $('wxConvSearch').addEventListener('input', LHX.debounce(renderList, 120));
    $('wxConvSearch').addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      const keyword = $('wxConvSearch').value.trim();
      if (keyword) location.href = `search.html?kw=${encodeURIComponent(keyword)}`;
    });
    $('wxConvAdd').addEventListener('click', () => LHX.toast('发起群聊 / 添加朋友为界面演示功能'));

    const searchPanel = $('wxSearchPanel');
    const searchInput = $('wxConvSearch');
    if (searchPanel) {
      searchInput.addEventListener('focus', () => searchPanel.classList.add('is-open'));
      searchInput.addEventListener('blur', () => setTimeout(() => searchPanel.classList.remove('is-open'), 160));
      searchPanel.addEventListener('mousedown', (event) => event.preventDefault());
      const goSearch = () => {
        const keyword = searchInput.value.trim();
        if (keyword) location.href = `search.html?kw=${encodeURIComponent(keyword)}`;
      };
      searchPanel.querySelector('[data-search-net]').addEventListener('click', goSearch);
      searchPanel.querySelectorAll('[data-recent]').forEach((btn) => {
        btn.addEventListener('click', () => {
          searchInput.value = btn.dataset.recent;
          goSearch();
        });
      });
      const mic = $('wxSearchMic');
      if (mic) mic.addEventListener('click', (event) => { event.preventDefault(); LHX.toast('语音搜索为界面演示功能'); });
    }

    document.querySelectorAll('#wxPayBar [data-pay-tab]').forEach((btn) => {
      btn.addEventListener('click', () => LHX.toast(`微信支付「${btn.dataset.payTab}」为界面演示功能`));
    });

    const input = $('wxInput');
    const sendBtn = $('wxSend');
    input.addEventListener('input', () => { sendBtn.disabled = !input.value.trim(); });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        submitMessage();
      }
    });
    sendBtn.addEventListener('click', submitMessage);

    document.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        if (tool === 'emoji') {
          $('wxEmojiPanel').classList.toggle('is-open');
          return;
        }
        LHX.toast(tool === 'voice' ? '语音输入为界面演示功能' : '该功能为界面演示');
      });
    });

    $('wxEmojiPanel').addEventListener('click', (event) => {
      const target = event.target.closest('[data-emoji]');
      if (!target) return;
      input.value += target.dataset.emoji;
      sendBtn.disabled = !input.value.trim();
      input.focus();
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('[data-tool="emoji"]') && !event.target.closest('#wxEmojiPanel')) {
        $('wxEmojiPanel').classList.remove('is-open');
      }
    });
  }

  async function submitMessage() {
    const input = $('wxInput');
    const sendBtn = $('wxSend');
    const content = input.value.trim();
    if (!content) return;
    if (!W.requireLogin('登录后才能发送消息')) return;

    sendBtn.disabled = true;
    try {
      const message = await LHX.fetch(`/conversations/${activeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content, type: 'text' }),
      });
      appendMessage(message);
      input.value = '';
      const conv = conversations.find((item) => item.id === activeId);
      if (conv) {
        conv.lastMessage = content;
        conv.lastTime = message.createdAt;
        conv.timeText = message.timeText;
        renderList();
      }
    } catch (error) {
      LHX.toast(error.message, 'error');
    } finally {
      sendBtn.disabled = !input.value.trim();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
