/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-search.js
 * 说明：全局搜索逻辑（联系人 / 聊天记录 / 公众号文章，支持 ?kw= 直达）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const W = window.LHXW;
  const input = document.getElementById('wxSearchInput');
  const box = document.getElementById('wxSearchResults');
  const form = document.getElementById('wxSearchForm');
  const sou = document.querySelector('.lhx-sou');

  function runSearch(keyword) {
    sou.classList.add('is-searching');
    search(keyword);
  }

  function init() {
    const keyword = new URLSearchParams(location.search).get('kw') || '';
    if (keyword) {
      input.value = keyword;
      runSearch(keyword);
    }
    input.addEventListener('input', LHX.debounce(() => {
      const value = input.value.trim();
      if (!value) {
        box.innerHTML = '';
        sou.classList.remove('is-searching');
        return;
      }
      runSearch(value);
    }, 280));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = input.value.trim();
      if (!value) return;
      history.replaceState(null, '', `search.html?kw=${encodeURIComponent(value)}`);
      runSearch(value);
    });
    document.querySelectorAll('.lhx-sou__tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lhx-sou__tabs button').forEach((item) => item.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    });
    input.focus();
  }

  async function search(keyword) {
    box.innerHTML = '<div class="lhx-wx-empty">正在搜索…</div>';
    try {
      const data = await LHX.fetch(`/search?kw=${encodeURIComponent(keyword)}`);
      const total = data.contacts.length + data.messages.length + data.articles.length;
      if (!total) {
        box.innerHTML = W.emptyHtml('没有找到相关内容', `换个关键词试试：${keyword}`);
        return;
      }
      box.innerHTML = [
        sectionHtml('联系人', data.contacts.length, data.contacts.map(contactRow).join('')),
        sectionHtml('聊天记录', data.messages.length, data.messages.map(messageRow).join('')),
        sectionHtml('公众号文章', data.articles.length, data.articles.map(articleRow).join('')),
      ].join('');
    } catch (error) {
      box.innerHTML = W.emptyHtml('搜索失败', error.message);
    }
  }

  function sectionHtml(title, count, rows) {
    if (!count) return '';
    return `<section class="lhx-wx-result-section">
      <h3>${title}<span>${count} 条</span></h3>
      ${rows}
    </section>`;
  }

  function contactRow(item) {
    return `<div class="lhx-wx-result-row" data-link="contact.html?id=${item.id}">
      <img src="${LHX.asset(item.avatar)}" alt="">
      <div class="lhx-wx-result-row__main">
        <div class="lhx-wx-result-row__title">${W.escape(item.displayName)}</div>
        <div class="lhx-wx-result-row__desc">微信号：${W.escape(item.wechatId)}${item.region ? ` · ${W.escape(item.region)}` : ''}</div>
      </div>
    </div>`;
  }

  function messageRow(item) {
    return `<div class="lhx-wx-result-row" data-link="chat.html?id=${item.conversationId}">
      <img src="${LHX.asset(item.avatar)}" alt="">
      <div class="lhx-wx-result-row__main">
        <div class="lhx-wx-result-row__title">${W.escape(item.name)}<span style="color:#b2b2b2;font-size:12px;margin-left:8px">${W.escape(item.timeText)}</span></div>
        <div class="lhx-wx-result-row__desc">${W.escape(item.content)}</div>
      </div>
    </div>`;
  }

  function articleRow(item) {
    return `<div class="lhx-wx-result-row" data-link="detail.html?id=${item.id}">
      <img src="${LHX.asset(item.cover)}" alt="">
      <div class="lhx-wx-result-row__main">
        <div class="lhx-wx-result-row__title">${W.escape(item.title)}</div>
        <div class="lhx-wx-result-row__desc">${W.escape(item.categoryName)} · ${W.escape(item.summary)}</div>
      </div>
    </div>`;
  }

  box.addEventListener('click', (event) => {
    const row = event.target.closest('[data-link]');
    if (row) location.href = row.dataset.link;
  });

  document.addEventListener('DOMContentLoaded', init);
})();
