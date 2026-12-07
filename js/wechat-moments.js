/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-moments.js
 * 说明：朋友圈逻辑（时间线、点赞、评论、详情模式）
 *       moments.html 展示全部动态，moment-detail.html 通过 ?id= 展示单条动态
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const W = window.LHXW;
  const mode = document.body.dataset.mode || 'list';
  const $ = (id) => document.getElementById(id);
  const currentUser = LHX.getUser() || { nickname: '刘恒湘', avatar: 'images/avatars/avatar-me.jpg' };

  function init() {
    const nameEl = $('wxMomentsMeName');
    const avatarEl = $('wxMomentsMeAvatar');
    if (nameEl) nameEl.textContent = currentUser.nickname;
    if (avatarEl) avatarEl.src = LHX.asset(currentUser.avatar || 'images/avatars/avatar-me.jpg');

    $('wxMomentFeed').addEventListener('click', onClick);
    $('wxMomentFeed').addEventListener('keydown', onKeydown);

    if (mode === 'detail') loadOne();
    else loadFeed();
  }

  async function loadFeed() {
    try {
      const data = await LHX.fetch('/moments?size=20');
      $('wxMomentFeed').innerHTML = data.list.length
        ? data.list.map(momentHtml).join('')
        : W.emptyHtml('朋友圈还很安静', '发布第一条动态吧');
    } catch (error) {
      $('wxMomentFeed').innerHTML = W.emptyHtml('无法加载朋友圈', error.message);
    }
  }

  async function loadOne() {
    const id = Number(new URLSearchParams(location.search).get('id'));
    if (!id) {
      $('wxMomentFeed').innerHTML = W.emptyHtml('缺少动态 id', '请从朋友圈列表进入');
      return;
    }
    try {
      const moment = await LHX.fetch(`/moments/${id}`);
      $('wxMomentFeed').innerHTML = momentHtml(moment, true);
    } catch (error) {
      $('wxMomentFeed').innerHTML = W.emptyHtml('无法加载动态', error.message);
    }
  }

  async function refreshMoment(id) {
    if (mode === 'detail') {
      await loadOne();
      return;
    }
    try {
      const moment = await LHX.fetch(`/moments/${id}`);
      const node = document.querySelector(`.lhx-wx-moment[data-moment="${id}"]`);
      if (!node) return;
      const holder = document.createElement('div');
      holder.innerHTML = momentHtml(moment);
      node.replaceWith(holder.firstElementChild);
    } catch {
      /* 忽略刷新失败 */
    }
  }

  function nl2br(text) {
    return W.escape(text).replace(/\n/g, '<br>');
  }

  function imagesHtml(images) {
    if (!images || !images.length) return '';
    const cls = images.length === 1 ? ' lhx-wx-moment__images is-single' : ' lhx-wx-moment__images';
    return `<div class="${cls.trim()}">
      ${images.map((src) => `<img src="${LHX.asset(src)}" alt="朋友圈图片" data-zoom>`).join('')}
    </div>`;
  }

  function socialHtml(moment) {
    const likes = moment.likes || [];
    const comments = moment.comments || [];
    if (!likes.length && !comments.length) return '';
    return `<div class="lhx-wx-moment__social">
      ${likes.length ? `<div class="lhx-wx-moment__likes">${W.sprite('heart-fill')}${likes.map((item) => W.escape(item.nickname)).join('，')}</div>` : ''}
      ${comments.map((item) => `<div class="lhx-wx-moment__comment"><b>${W.escape(item.nickname)}</b>：${nl2br(item.content)}</div>`).join('')}
    </div>`;
  }

  function momentHtml(moment, detail) {
    const replyOpen = detail || mode === 'detail';
    return `<article class="lhx-wx-moment" data-moment="${moment.id}">
      <img class="lhx-wx-moment__avatar" src="${LHX.asset(moment.author.avatar)}" alt="${W.escape(moment.author.nickname)}">
      <div class="lhx-wx-moment__main">
        <div class="lhx-wx-moment__name">${W.escape(moment.author.nickname)}</div>
        <div class="lhx-wx-moment__text">${nl2br(moment.content)}</div>
        ${imagesHtml(moment.images)}
        ${moment.location ? `<div class="lhx-wx-moment__loc">${W.sprite('globe')}${W.escape(moment.location)}</div>` : ''}
        <div class="lhx-wx-moment__foot">
          <a href="moment-detail.html?id=${moment.id}">${W.escape(moment.timeText)}</a>
          <div class="lhx-wx-moment__actions">
            <button class="lhx-wx-moment__act${moment.liked ? ' is-liked' : ''}" type="button" data-like="${moment.id}">
              ${W.sprite(moment.liked ? 'heart-fill' : 'heart')}${moment.liked ? '已赞' : '赞'}
            </button>
            <button class="lhx-wx-moment__act" type="button" data-comment-toggle="${moment.id}">
              ${W.sprite('comment')}评论
            </button>
          </div>
        </div>
        ${socialHtml(moment)}
        <div class="lhx-wx-moment__reply${replyOpen ? ' is-open' : ''}" data-reply="${moment.id}">
          <input type="text" placeholder="评论…" maxlength="200" data-comment-input="${moment.id}">
          <button class="lhx-wx-btn lhx-wx-btn--s" type="button" data-comment-send="${moment.id}">发送</button>
        </div>
      </div>
    </article>`;
  }

  async function onClick(event) {
    const likeBtn = event.target.closest('[data-like]');
    if (likeBtn) {
      if (!W.requireLogin('登录后才能点赞')) return;
      try {
        const result = await LHX.fetch(`/moments/${likeBtn.dataset.like}/like`, { method: 'POST' });
        LHX.toast(result.liked ? '已点赞' : '已取消点赞');
        await refreshMoment(Number(likeBtn.dataset.like));
      } catch (error) {
        LHX.toast(error.message, 'error');
      }
      return;
    }

    const toggle = event.target.closest('[data-comment-toggle]');
    if (toggle) {
      const article = toggle.closest('.lhx-wx-moment');
      const reply = article.querySelector('.lhx-wx-moment__reply');
      reply.classList.toggle('is-open');
      if (reply.classList.contains('is-open')) reply.querySelector('input').focus();
      return;
    }

    const sendBtn = event.target.closest('[data-comment-send]');
    if (sendBtn) submitComment(Number(sendBtn.dataset.commentSend));
  }

  function onKeydown(event) {
    if (event.key !== 'Enter') return;
    const input = event.target.closest('[data-comment-input]');
    if (!input) return;
    event.preventDefault();
    submitComment(Number(input.dataset.commentInput));
  }

  async function submitComment(momentId) {
    if (!W.requireLogin('登录后才能评论')) return;
    const input = document.querySelector(`[data-comment-input="${momentId}"]`);
    const content = input.value.trim();
    if (!content) return;
    try {
      await LHX.fetch(`/moments/${momentId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      input.value = '';
      LHX.toast('评论成功');
      await refreshMoment(momentId);
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
