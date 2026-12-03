/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-favorites.js
 * 说明：收藏页逻辑（登录校验、收藏列表渲染、取消收藏）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const W = window.LHXW;
  const box = document.getElementById('wxFavoriteList');

  function loginHtml() {
    return `<div class="lhx-wx-profile-card" style="text-align:center">
      <div class="lhx-wx-profile-card__name" style="font-size:18px">登录后查看收藏</div>
      <p style="color:#9a9a9a;font-size:13px;margin:10px 0 20px">演示账号：demo / lhx123456</p>
      <a class="lhx-wx-btn" href="${LHX.loginUrl()}">去登录</a>
    </div>`;
  }

  async function load() {
    if (!LHX.getToken()) {
      box.innerHTML = loginHtml();
      return;
    }
    try {
      const list = await LHX.fetch('/user/favorites');
      if (!list.length) {
        box.innerHTML = W.emptyHtml('还没有收藏', '在公众号文章详情页点击收藏即可出现在这里');
        return;
      }
      box.innerHTML = list.map(rowHtml).join('');
    } catch (error) {
      box.innerHTML = W.emptyHtml('无法加载收藏', error.message);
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
          <span>收藏于 ${W.escape(String(item.favoriteAt).slice(0, 10))}</span>
          <button class="lhx-wx-btn lhx-wx-btn--s lhx-wx-btn--line" type="button" data-remove="${item.id}">取消收藏</button>
        </div>
      </div>
    </div>`;
  }

  box.addEventListener('click', async (event) => {
    const removeBtn = event.target.closest('[data-remove]');
    if (removeBtn) {
      event.stopPropagation();
      const id = Number(removeBtn.dataset.remove);
      removeBtn.disabled = true;
      try {
        await LHX.fetch(`/user/favorites/${id}`, { method: 'DELETE' });
        LHX.toast('已取消收藏');
        const row = removeBtn.closest('.lhx-wx-article-row');
        if (row) row.remove();
      } catch (error) {
        LHX.toast(error.message, 'error');
        removeBtn.disabled = false;
      }
      return;
    }
    const row = event.target.closest('[data-open]');
    if (row) location.href = `detail.html?id=${row.dataset.open}`;
  });

  document.addEventListener('DOMContentLoaded', () => {
    const note = document.getElementById('wxFavNote');
    if (note) note.addEventListener('click', () => LHX.toast('写笔记为界面演示功能'));
    load();
  });
})();
