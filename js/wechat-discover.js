/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-12-07
 * 文件：js/wechat-discover.js
 * 说明：发现页交互
 *       左侧菜单切换朋友圈 / 视频号 / 搜一搜 / 游戏 / 小程序
 *       搜一搜支持输入与热词跳转，视频号、游戏、小程序为界面演示
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const LHX_VIEWS = ['search', 'video', 'game', 'mini'];

  function lhxSwitchView(view) {
    if (!LHX_VIEWS.includes(view)) view = 'search';
    document.querySelectorAll('[data-nav-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.navView === view);
    });
    document.querySelectorAll('[data-view-panel]').forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.viewPanel === view);
    });
    const url = new URL(location.href);
    if (view === 'search') url.searchParams.delete('view');
    else url.searchParams.set('view', view);
    history.replaceState(null, '', url.pathname + url.search);
  }

  function lhxGoSearch(keyword) {
    const value = String(keyword || '').trim();
    if (!value) {
      LHX.toast('请输入搜索内容');
      return;
    }
    location.href = `search.html?kw=${encodeURIComponent(value)}`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const view = new URLSearchParams(location.search).get('view') || 'search';
    lhxSwitchView(view);

    document.querySelectorAll('[data-nav-view]').forEach((btn) => {
      if (btn.tagName === 'A') return;
      btn.addEventListener('click', () => lhxSwitchView(btn.dataset.navView));
    });

    const form = document.getElementById('wxDiscoverSearchForm');
    const input = document.getElementById('wxDiscoverSearchInput');
    if (form && input) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        lhxGoSearch(input.value);
      });
    }

    document.querySelectorAll('#wxDiscoverTabs [data-scope]').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#wxDiscoverTabs [data-scope]').forEach((item) => {
          item.classList.toggle('is-active', item === tab);
        });
        if (tab.dataset.scope !== '全部' && input) input.placeholder = `搜索${tab.dataset.scope}`;
        else if (input) input.placeholder = '搜索';
      });
    });

    document.querySelectorAll('#wxDiscoverHot [data-hot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (input) input.value = btn.dataset.hot;
        lhxGoSearch(btn.dataset.hot);
      });
    });
  });
})();
