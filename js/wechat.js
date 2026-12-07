/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat.js
 * 说明：微信桌面客户端公共外壳（左侧功能栏、窗口标题栏、会话项、表情面板、图片预览）
 *       依赖 js/common.js 提供的 LHX.fetch / 登录态 / Toast
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const WX_ICON = 'images/icons/wechat.svg#lhx-wx-';
  const LHX_ICON = 'images/icons/sprite.svg#lhx-i-';

  const NAV_ITEMS = [
    { key: 'chat', label: '聊天', icon: 'chat', href: 'index.html' },
    { key: 'contacts', label: '通讯录', icon: 'contacts', href: 'contacts.html' },
    { key: 'favorites', label: '收藏', icon: 'collect', href: 'favorites.html' },
    { key: 'moments', label: '朋友圈', icon: 'compass', href: 'moments.html' },
  ];

  const EMOJIS = [
    '😀', '😄', '😁', '😆', '😅', '😂', '🙂', '😉', '😊', '😍',
    '😘', '😜', '🤪', '🤔', '🤨', '😐', '😴', '😪', '😷', '🤒',
    '🥳', '😎', '😭', '😤', '😡', '👍', '👌', '🙏', '👏', '💪',
    '🎉', '❤️', '💔', '🌹', '☕', '🍰', '🎁', '⭐', '🔥', '✅',
  ];

  function esc(text) {
    return LHX.escape(text);
  }

  function icon(name, cls = '') {
    return `<svg class="lhx-wx-icon ${cls}" aria-hidden="true"><use href="${WX_ICON}${name}"></use></svg>`;
  }

  function sprite(name, cls = '') {
    return `<svg class="lhx-wx-icon ${cls}" aria-hidden="true"><use href="${LHX_ICON}${name}"></use></svg>`;
  }

  function currentUser() {
    const user = LHX.getUser();
    if (user && user.nickname) return user;
    return { nickname: '刘恒湘', avatar: 'images/avatars/avatar-me.jpg' };
  }

  function showProfileCard() {
    if (document.getElementById('wxProfileMask')) return;
    const user = currentUser();
    const mask = document.createElement('div');
    mask.id = 'wxProfileMask';
    mask.className = 'lhx-wx-profile-mask';
    mask.innerHTML = `
      <div class="lhx-wx-profile-card">
        <button class="lhx-wx-profile-card__close" type="button" data-profile-close title="关闭">×</button>
        <img class="lhx-wx-profile-card__avatar" src="${LHX.asset(user.avatar || 'images/avatars/avatar-me.jpg')}" alt="">
        <h3>${esc(user.nickname || '刘恒湘')}</h3>
        <p class="lhx-wx-profile-card__meta">微信号：${esc(user.username || 'demo_lhx')}</p>
        <p class="lhx-wx-profile-card__meta">地区：辽宁 大连</p>
        <div class="lhx-wx-profile-card__qr"><img src="${LHX.asset('images/qr-download.png')}" alt="二维码"></div>
        <p class="lhx-wx-profile-card__tip">扫一扫上面的二维码图案，加我为朋友</p>
        <div class="lhx-wx-profile-card__actions">
          <a href="moments.html">朋友圈</a>
          <a href="favorites.html">我的收藏</a>
          <a href="news.html">公众号</a>
        </div>
      </div>`;
    document.body.appendChild(mask);
    requestAnimationFrame(() => mask.classList.add('is-open'));
    mask.addEventListener('click', (event) => {
      if (event.target === mask || event.target.closest('[data-profile-close]')) {
        mask.classList.remove('is-open');
        setTimeout(() => mask.remove(), 180);
      }
    });
  }

  function railHtml(active) {
    const user = currentUser();
    return `
      <button class="lhx-wx-rail__avatar" type="button" id="wxRailAvatar" title="${esc(user.nickname)}">
        <img src="${LHX.asset(user.avatar || 'images/avatars/avatar-me.jpg')}" alt="我的头像">
        <span class="lhx-wx-rail__badge lhx-wx-hidden" id="wxRailUnread"></span>
      </button>
      ${NAV_ITEMS.map((item) => `
        <a class="lhx-wx-rail__btn${item.key === active ? ' is-active' : ''}" href="${item.href}" data-nav="${item.key}" title="${item.label}">
          ${icon(item.icon)}
        </a>`).join('')}
      <div class="lhx-wx-rail__spacer"></div>
      <button class="lhx-wx-rail__btn" type="button" id="wxRailPhone" title="手机互传">${icon('phone')}</button>
      <button class="lhx-wx-rail__btn" type="button" id="wxRailMenuBtn" title="更多">${icon('more')}</button>
      <div class="lhx-wx-rail__menu" id="wxRailMenu">
        <button type="button" data-rail-demo="聊天文件">聊天文件</button>
        <button type="button" data-rail-demo="聊天记录管理">聊天记录管理</button>
        <button type="button" data-rail-demo="加载历史聊天记录">加载历史聊天记录</button>
        <button type="button" data-rail-demo="锁定">锁定</button>
        <button type="button" data-rail-demo="意见反馈">意见反馈</button>
        <button type="button" data-rail-demo="设置">设置</button>
        <hr>
        <a href="ai.html">AI 助手</a>
        <a href="admin/dashboard.html">后台管理</a>
        <hr>
        <button type="button" id="wxRailLogout">退出登录</button>
      </div>`;
  }

  function titlebarHtml() {
    return `
      <button class="lhx-wx-winbtn" type="button" data-win="pin" title="置顶">${icon('pin')}</button>
      <button class="lhx-wx-winbtn" type="button" data-win="min" title="最小化">${icon('min')}</button>
      <button class="lhx-wx-winbtn" type="button" data-win="max" title="最大化">${icon('max')}</button>
      <button class="lhx-wx-winbtn lhx-wx-winbtn--close" type="button" data-win="close" title="关闭">${sprite('close')}</button>`;
  }

  function bindShell() {
    const menuBtn = document.getElementById('wxRailMenuBtn');
    const menu = document.getElementById('wxRailMenu');
    if (menuBtn && menu) {
      menuBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        menu.classList.toggle('is-open');
      });
      document.addEventListener('click', () => menu.classList.remove('is-open'));
    }

    document.querySelectorAll('[data-rail-demo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        menu.classList.remove('is-open');
        LHX.toast(`${btn.dataset.railDemo}为界面演示功能`);
      });
    });

    const logoutBtn = document.getElementById('wxRailLogout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        LHX.clearAuth();
        LHX.toast('已退出登录');
        setTimeout(() => { location.href = 'login.html'; }, 500);
      });
    }

    const phone = document.getElementById('wxRailPhone');
    if (phone) phone.addEventListener('click', () => LHX.toast('手机互传为界面演示功能'));

    const avatar = document.getElementById('wxRailAvatar');
    if (avatar) avatar.addEventListener('click', showProfileCard);

    document.querySelectorAll('[data-win]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.win;
        if (type === 'pin') {
          btn.classList.toggle('is-pinned');
          LHX.toast(btn.classList.contains('is-pinned') ? '窗口已置顶（演示）' : '已取消置顶');
          return;
        }
        if (type === 'close') LHX.toast('网页演示版，请直接关闭浏览器标签页');
        else LHX.toast(type === 'min' ? '最小化（演示）' : '最大化（演示）');
      });
    });
  }

  function mount() {
    if (!LHX.getToken()) {
      location.replace(LHX.loginUrl());
      return;
    }
    const page = document.body.dataset.page || 'chat';
    const rail = document.getElementById('wxRail');
    const titlebar = document.getElementById('wxTitlebar');
    if (rail) rail.innerHTML = railHtml(page === 'discover' ? 'moments' : page);
    if (titlebar) titlebar.innerHTML = titlebarHtml();
    bindShell();
    refreshUnread();
  }

  async function refreshUnread() {
    try {
      const data = await LHX.fetch('/conversations');
      const badge = document.getElementById('wxRailUnread');
      if (!badge) return;
      if (data.unread > 0) {
        badge.textContent = data.unread > 99 ? '99+' : String(data.unread);
        badge.classList.remove('lhx-wx-hidden');
      } else {
        badge.classList.add('lhx-wx-hidden');
      }
    } catch {
      /* 未启动服务时静默 */
    }
  }

  function emptyHtml(title, desc) {
    return `<div class="lhx-wx-empty">
      ${icon('chat')}
      <div>${esc(title)}</div>
      <div>${esc(desc || '')}</div>
    </div>`;
  }

  function conversationHtml(conv, activeId) {
    const unread = conv.unread > 0
      ? `<span class="lhx-wx-conv__badge">${conv.unread > 99 ? '99+' : conv.unread}</span>`
      : '';
    const mute = conv.muted ? icon('bell-off', 'lhx-wx-conv__mute') : '';
    return `
      <div class="lhx-wx-conv${conv.id === activeId ? ' is-active' : ''}" data-conv="${conv.id}">
        <div class="lhx-wx-conv__avatar">
          <img src="${LHX.asset(conv.avatar)}" alt="${esc(conv.name)}">
          ${unread}
        </div>
        <div class="lhx-wx-conv__main">
          <div class="lhx-wx-conv__row">
            <span class="lhx-wx-conv__name">${esc(conv.name)}</span>
            <span class="lhx-wx-conv__time">${esc(conv.timeText)}</span>
          </div>
          <div class="lhx-wx-conv__row">
            <span class="lhx-wx-conv__msg"><span>${esc(conv.lastMessage || '')}</span></span>
            ${mute}
          </div>
        </div>
      </div>`;
  }

  function needSeparator(prevTime, currentTime) {
    if (!prevTime) return true;
    const prev = new Date(String(prevTime).replace(' ', 'T')).getTime();
    const current = new Date(String(currentTime).replace(' ', 'T')).getTime();
    if (Number.isNaN(prev) || Number.isNaN(current)) return true;
    return current - prev > 5 * 60 * 1000;
  }

  function timeLabel(value) {
    if (!value) return '';
    const date = new Date(String(value).replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) return String(value);
    const now = new Date();
    const pad = (num) => String(num).padStart(2, '0');
    const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const time = date.getTime();
    if (time >= todayStart) return hm;
    if (time >= todayStart - 86400000) return `昨天 ${hm}`;
    return `${date.getMonth() + 1}月${date.getDate()}日 ${hm}`;
  }

  function requireLogin(message) {
    if (LHX.getToken()) return true;
    LHX.toast(message || '该操作需要登录');
    setTimeout(() => { location.href = LHX.loginUrl(); }, 900);
    return false;
  }

  function emojiPanelHtml() {
    return EMOJIS.map((emoji) => `<button class="lhx-wx-emoji" type="button" data-emoji="${emoji}">${emoji}</button>`).join('');
  }

  let lightboxEl = null;
  function lightbox(src) {
    if (!lightboxEl) {
      lightboxEl = document.createElement('div');
      lightboxEl.className = 'lhx-wx-lightbox';
      lightboxEl.innerHTML = '<img alt="图片预览">';
      lightboxEl.addEventListener('click', () => lightboxEl.classList.remove('is-open'));
      document.body.appendChild(lightboxEl);
    }
    lightboxEl.querySelector('img').src = src;
    lightboxEl.classList.add('is-open');
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-zoom]');
    if (target) lightbox(target.getAttribute('src') || target.dataset.zoom);
  });

  document.addEventListener('DOMContentLoaded', mount);

  window.LHXW = {
    icon,
    sprite,
    escape: esc,
    user: currentUser,
    mount,
    refreshUnread,
    emptyHtml,
    conversationHtml,
    needSeparator,
    timeLabel,
    requireLogin,
    emojiPanelHtml,
    lightbox,
    emojiList: EMOJIS,
  };
})();
