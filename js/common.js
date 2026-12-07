/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/common.js
 * 说明：全站公共脚本（接口请求、登录态、页头渲染、提示、分页、滚动监听、滚动入场）
 */
(function () {
  'use strict';

  const LHX_API = '/api';
  const LHX_TOKEN_KEY = 'lhx_token';
  const LHX_USER_KEY = 'lhx_user';
  const LHX_IS_ADMIN_DIR = location.pathname.includes('/admin/');
  const LHX_ASSET_BASE = LHX_IS_ADMIN_DIR ? '../' : '';

  function lhxAsset(path) {
    if (!path) return '';
    return /^(https?:)?\/\//.test(path) ? path : LHX_ASSET_BASE + path;
  }

  /* ---------------- 登录态 ---------------- */
  function lhxGetToken() {
    return localStorage.getItem(LHX_TOKEN_KEY) || '';
  }

  function lhxSetAuth(token, user) {
    localStorage.setItem(LHX_TOKEN_KEY, token);
    localStorage.setItem(LHX_USER_KEY, JSON.stringify(user || {}));
  }

  function lhxGetUser() {
    try {
      const lhxUser = JSON.parse(localStorage.getItem(LHX_USER_KEY) || 'null');
      if (!lhxUser) return null;
      let lhxChanged = false;
      if (!lhxUser.nickname || lhxUser.nickname === '演示用户') {
        lhxUser.nickname = '刘恒湘';
        lhxChanged = true;
      }
      if (!lhxUser.avatar || /avatar-2\.svg$/.test(lhxUser.avatar)) {
        lhxUser.avatar = 'images/avatars/avatar-me.jpg';
        lhxChanged = true;
      }
      if (lhxChanged) localStorage.setItem(LHX_USER_KEY, JSON.stringify(lhxUser));
      return lhxUser;
    } catch {
      return null;
    }
  }

  function lhxClearAuth() {
    localStorage.removeItem(LHX_TOKEN_KEY);
    localStorage.removeItem(LHX_USER_KEY);
  }

  function lhxLoginUrl() {
    const lhxBack = LHX_IS_ADMIN_DIR
      ? 'admin/' + location.pathname.split('/').pop() + location.search
      : location.pathname.split('/').pop() + location.search;
    return `${LHX_IS_ADMIN_DIR ? '../' : ''}login.html?redirect=${encodeURIComponent(lhxBack)}`;
  }

  /* ---------------- 请求封装 ---------------- */
  async function lhxFetch(path, options = {}) {
    const lhxHeaders = Object.assign({}, options.headers);
    if (options.body && !lhxHeaders['Content-Type']) lhxHeaders['Content-Type'] = 'application/json';
    const lhxToken = lhxGetToken();
    if (lhxToken) lhxHeaders.Authorization = `Bearer ${lhxToken}`;

    let lhxResponse;
    try {
      lhxResponse = await fetch(LHX_API + path, Object.assign({}, options, { headers: lhxHeaders }));
    } catch {
      throw new Error('网络连接失败，请确认后端服务已启动');
    }

    let lhxJson;
    try {
      lhxJson = await lhxResponse.json();
    } catch {
      throw new Error('服务器响应格式异常');
    }

    if (lhxJson.code === 401) {
      lhxClearAuth();
      if (!location.pathname.endsWith('login.html')) location.href = lhxLoginUrl();
      throw new Error(lhxJson.message || '登录已失效');
    }
    if (lhxJson.code !== 0) {
      const lhxError = new Error(lhxJson.message || '请求失败');
      lhxError.code = lhxJson.code;
      throw lhxError;
    }
    return lhxJson.data;
  }

  /* ---------------- 工具函数 ---------------- */
  function lhxEscape(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function lhxFormatDate(value) {
    if (!value) return '';
    return String(value).slice(0, 10);
  }

  function lhxFormatNumber(value) {
    const lhxNum = Number(value) || 0;
    if (lhxNum >= 10000) return `${(lhxNum / 10000).toFixed(1)} 万`;
    return String(lhxNum);
  }

  let lhxToastTimer = 0;
  function lhxToast(message, type = 'ok') {
    let lhxEl = document.querySelector('.lhx-toast');
    if (!lhxEl) {
      lhxEl = document.createElement('div');
      lhxEl.className = 'lhx-toast';
      document.body.appendChild(lhxEl);
    }
    lhxEl.className = `lhx-toast${type === 'error' ? ' is-error' : ''}`;
    lhxEl.textContent = message;
    requestAnimationFrame(() => lhxEl.classList.add('is-show'));
    clearTimeout(lhxToastTimer);
    lhxToastTimer = setTimeout(() => lhxEl.classList.remove('is-show'), 2600);
  }

  function lhxDebounce(fn, wait = 300) {
    let lhxTimer = 0;
    return function (...args) {
      clearTimeout(lhxTimer);
      lhxTimer = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /* ---------------- 页头：导航高亮 + 登录态 ---------------- */
  function lhxInitHeader() {
    const lhxHeader = document.querySelector('.lhx-header');
    const lhxPage = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
    document.querySelectorAll('.lhx-nav__link').forEach((link) => {
      if (link.dataset.nav === lhxPage) link.classList.add('is-active');
    });

    const lhxUserBox = document.getElementById('lhxHeaderUser');
    const lhxUser = lhxGetUser();
    if (lhxUserBox) {
      if (lhxGetToken() && lhxUser) {
        lhxUserBox.innerHTML = `
          <a class="lhx-header__user" href="${LHX_IS_ADMIN_DIR ? '../' : ''}profile.html" title="进入个人中心">
            <img class="lhx-header__avatar" src="${lhxEscape(lhxAsset(lhxUser.avatar || 'images/avatars/avatar-2.svg'))}" alt="用户头像">
            <span class="lhx-header__name">${lhxEscape(lhxUser.nickname || lhxUser.username)}</span>
          </a>
          <button class="lhx-icon-btn" type="button" id="lhxLogoutBtn" title="退出登录">
            <svg class="lhx-icon"><use href="images/icons/sprite.svg#lhx-i-logout"></use></svg>
          </button>`;
        document.getElementById('lhxLogoutBtn').addEventListener('click', () => {
          lhxClearAuth();
          lhxToast('已退出登录');
          setTimeout(() => { location.href = LHX_IS_ADMIN_DIR ? '../index.html' : 'index.html'; }, 500);
        });
      } else {
        lhxUserBox.innerHTML = `
          <a class="lhx-btn lhx-btn--s lhx-btn--ghost" href="${LHX_IS_ADMIN_DIR ? '../' : ''}login.html">登录</a>
          <a class="lhx-btn lhx-btn--s" href="${LHX_IS_ADMIN_DIR ? '../' : ''}register.html">注册</a>`;
      }
    }

    // 滚动监听：页头吸顶阴影
    if (lhxHeader) {
      const lhxOnScroll = () => lhxHeader.classList.toggle('is-scrolled', window.scrollY > 8);
      window.addEventListener('scroll', lhxOnScroll, { passive: true });
      lhxOnScroll();
    }
  }

  /* ---------------- 回到顶部 ---------------- */
  function lhxInitBackTop() {
    if (LHX_IS_ADMIN_DIR || document.body.classList.contains('lhx-wx') || location.pathname.endsWith('login.html') || location.pathname.endsWith('register.html')) return;
    const lhxBtn = document.createElement('button');
    lhxBtn.type = 'button';
    lhxBtn.className = 'lhx-backtop';
    lhxBtn.title = '回到顶部';
    lhxBtn.innerHTML = '<svg class="lhx-icon"><use href="images/icons/sprite.svg#lhx-i-arrow-up"></use></svg>';
    lhxBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    document.body.appendChild(lhxBtn);
    window.addEventListener('scroll', () => {
      lhxBtn.classList.toggle('is-show', window.scrollY > 480);
    }, { passive: true });
  }

  /* ---------------- 滚动入场动画 ---------------- */
  function lhxInitReveal() {
    const lhxItems = document.querySelectorAll('.lhx-reveal');
    if (!lhxItems.length) return;
    if (!('IntersectionObserver' in window)) {
      lhxItems.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const lhxObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          lhxObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    lhxItems.forEach((el) => lhxObserver.observe(el));
  }

  /* ---------------- 数字滚动 ---------------- */
  function lhxCountUp(el, target, duration = 1200) {
    const lhxStart = performance.now();
    const lhxTarget = Number(target) || 0;
    function lhxTick(now) {
      const lhxProgress = Math.min((now - lhxStart) / duration, 1);
      const lhxEase = 1 - Math.pow(1 - lhxProgress, 3);
      el.textContent = Math.round(lhxTarget * lhxEase).toLocaleString('zh-CN');
      if (lhxProgress < 1) requestAnimationFrame(lhxTick);
    }
    requestAnimationFrame(lhxTick);
  }

  /* ---------------- 文章卡片 ---------------- */
  function lhxArticleCard(item) {
    return `
      <a class="lhx-article-card lhx-reveal" href="detail.html?id=${item.id}">
        <div class="lhx-article-card__cover">
          <img src="${lhxEscape(item.cover)}" alt="${lhxEscape(item.title)}" loading="lazy">
          <span class="lhx-tag">${lhxEscape(item.categoryName || '微信资讯')}</span>
        </div>
        <div class="lhx-article-card__body">
          <h3 class="lhx-article-card__title">${lhxEscape(item.title)}</h3>
          <p class="lhx-article-card__summary">${lhxEscape(item.summary)}</p>
          <div class="lhx-article-card__meta">
            <span>${lhxEscape(lhxFormatDate(item.createdAt))}</span>
            <span>阅读 ${lhxFormatNumber(item.views)}</span>
          </div>
        </div>
      </a>`;
  }

  function lhxRenderCards(container, list) {
    if (!container) return;
    if (!list.length) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = list.map(lhxArticleCard).join('');
    lhxInitReveal();
  }

  /* ---------------- 分页组件 ---------------- */
  function lhxRenderPagination(container, options) {
    if (!container) return;
    const { total, page, size, onChange } = options;
    const lhxPages = Math.max(1, Math.ceil(total / size));
    if (total === 0) {
      container.innerHTML = '';
      return;
    }
    const lhxWindow = [];
    const lhxStart = Math.max(1, page - 2);
    const lhxEnd = Math.min(lhxPages, lhxStart + 4);
    for (let i = lhxStart; i <= lhxEnd; i += 1) lhxWindow.push(i);

    container.innerHTML = `
      <button class="lhx-page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>上一页</button>
      ${lhxWindow.map((num) => `<button class="lhx-page-btn ${num === page ? 'is-active' : ''}" data-page="${num}">${num}</button>`).join('')}
      <button class="lhx-page-btn" data-page="${page + 1}" ${page >= lhxPages ? 'disabled' : ''}>下一页</button>
      <span class="lhx-pagination__info">共 ${total} 条 / ${lhxPages} 页</span>`;

    container.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lhxTarget = Number(btn.dataset.page);
        if (!Number.isInteger(lhxTarget) || lhxTarget < 1 || lhxTarget > lhxPages || lhxTarget === page) return;
        onChange(lhxTarget);
      });
    });
  }

  /* ---------------- 空状态 ---------------- */
  function lhxEmptyHtml(title, desc) {
    return `
      <div class="lhx-empty" style="grid-column:1/-1">
        <svg class="lhx-icon"><use href="images/icons/sprite.svg#lhx-i-search"></use></svg>
        <h4>${lhxEscape(title)}</h4>
        <p>${lhxEscape(desc)}</p>
      </div>`;
  }

  /* ---------------- 初始化 ---------------- */
  document.addEventListener('DOMContentLoaded', () => {
    lhxInitHeader();
    lhxInitBackTop();
    lhxInitReveal();
  });

  // 暴露到全局，供各页面脚本与后台脚本使用
  window.LHX = {
    api: LHX_API,
    fetch: lhxFetch,
    getToken: lhxGetToken,
    setAuth: lhxSetAuth,
    getUser: lhxGetUser,
    clearAuth: lhxClearAuth,
    loginUrl: lhxLoginUrl,
    toast: lhxToast,
    asset: lhxAsset,
    escape: lhxEscape,
    formatDate: lhxFormatDate,
    formatNumber: lhxFormatNumber,
    debounce: lhxDebounce,
    countUp: lhxCountUp,
    articleCard: lhxArticleCard,
    renderCards: lhxRenderCards,
    renderPagination: lhxRenderPagination,
    emptyHtml: lhxEmptyHtml,
    initReveal: lhxInitReveal,
  };
})();
