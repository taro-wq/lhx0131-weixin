/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/news.js
 * 说明：公众号文章列表页（分类筛选、分页加载、跳转详情）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const W = window.LHXW;
  const listBox = document.getElementById('wxNewsList');
  const tabsBox = document.getElementById('wxNewsTabs');
  const moreBtn = document.getElementById('wxNewsMore');

  const state = { categoryId: 0, page: 1, size: 6, total: 0, loading: false };

  function init() {
    moreBtn.addEventListener('click', () => loadArticles(false));
    loadCategories();
    loadArticles(true);
  }

  async function loadCategories() {
    try {
      const list = await LHX.fetch('/categories');
      tabsBox.innerHTML = [
        `<button class="lhx-wx-tab is-active" type="button" data-category="0">全部</button>`,
        ...list.map((item) => `<button class="lhx-wx-tab" type="button" data-category="${item.id}">${W.escape(item.name)}</button>`),
      ].join('');
      tabsBox.querySelectorAll('[data-category]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (state.loading) return;
          state.categoryId = Number(btn.dataset.category);
          tabsBox.querySelectorAll('.lhx-wx-tab').forEach((el) => el.classList.toggle('is-active', el === btn));
          loadArticles(true);
        });
      });
    } catch {
      tabsBox.innerHTML = '';
    }
  }

  async function loadArticles(reset) {
    if (state.loading) return;
    state.loading = true;
    if (reset) {
      state.page = 1;
      state.total = 0;
      listBox.innerHTML = '<div class="lhx-wx-empty">正在加载文章…</div>';
    }
    moreBtn.disabled = true;
    moreBtn.textContent = '加载中…';

    try {
      const query = new URLSearchParams({
        page: String(state.page),
        size: String(state.size),
        categoryId: String(state.categoryId),
      });
      const data = await LHX.fetch(`/articles?${query.toString()}`);
      state.total = data.total;
      const html = data.list.map(rowHtml).join('');
      if (reset) listBox.innerHTML = html || W.emptyHtml('该分类下暂无文章', '换个分类看看');
      else listBox.insertAdjacentHTML('beforeend', html);

      const loaded = reset ? data.list.length : listBox.querySelectorAll('[data-open]').length;
      const hasMore = loaded < state.total;
      moreBtn.classList.toggle('lhx-wx-hidden', !hasMore);
      if (hasMore) state.page += 1;
    } catch (error) {
      if (reset) listBox.innerHTML = W.emptyHtml('无法加载文章', error.message);
      else LHX.toast(error.message, 'error');
    } finally {
      state.loading = false;
      moreBtn.disabled = false;
      moreBtn.textContent = '加载更多';
    }
  }

  function rowHtml(item) {
    return `<div class="lhx-wx-article-row" data-open="${item.id}">
      <img class="lhx-wx-article-row__cover" src="${LHX.asset(item.cover)}" alt="${W.escape(item.title)}">
      <div class="lhx-wx-article-row__main">
        <div>
          <div class="lhx-wx-article-row__title">${W.escape(item.title)}</div>
          <div class="lhx-wx-article-row__desc">${W.escape(item.summary)}</div>
        </div>
        <div class="lhx-wx-article-row__meta">
          <span>${W.escape(item.categoryName)}</span>
          <span>${W.escape(String(item.createdAt).slice(0, 10))}</span>
          <span>阅读 ${item.views}</span>
        </div>
      </div>
    </div>`;
  }

  listBox.addEventListener('click', (event) => {
    const row = event.target.closest('[data-open]');
    if (row) location.href = `detail.html?id=${row.dataset.open}`;
  });

  document.addEventListener('DOMContentLoaded', init);
})();
