/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/detail.js
 * 说明：公众号文章详情逻辑（正文渲染、收藏、评论列表与发表）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const W = window.LHXW;
  const root = document.getElementById('wxArticleRoot');
  const sub = document.getElementById('wxArticleSub');
  const articleId = Number(new URLSearchParams(location.search).get('id'));

  let article = null;
  let favorited = false;
  let commentCount = 0;

  async function init() {
    if (!articleId) {
      root.innerHTML = W.emptyHtml('缺少文章 id', '请从公众号列表进入');
      return;
    }
    try {
      const [data, comments] = await Promise.all([
        LHX.fetch(`/articles/${articleId}`),
        LHX.fetch(`/articles/${articleId}/comments`),
      ]);
      article = data;
      commentCount = data.commentCount || comments.length;

      if (LHX.getToken()) {
        try {
          const favorites = await LHX.fetch('/user/favorites');
          favorited = favorites.some((item) => item.id === articleId);
        } catch {
          favorited = false;
        }
      }
      render(comments);
    } catch (error) {
      root.innerHTML = W.emptyHtml('无法加载文章', error.message);
      sub.textContent = '加载失败';
    }
  }

  function render(comments) {
    sub.textContent = `${article.categoryName} · ${String(article.createdAt).slice(0, 10)} · 阅读 ${article.views}`;
    root.innerHTML = `<article class="lhx-wx-article">
      <h1 class="lhx-wx-article__title">${W.escape(article.title)}</h1>
      <div class="lhx-wx-article__meta">
        <b>${W.escape(article.author)}</b>
        <span>${W.escape(article.categoryName)}</span>
        <span>${W.escape(String(article.createdAt).slice(0, 16))}</span>
        <span>阅读 ${article.views}</span>
        <span>评论 ${commentCount}</span>
      </div>
      <img class="lhx-wx-article__cover" src="${LHX.asset(article.cover)}" alt="${W.escape(article.title)}">
      <div class="lhx-wx-article__body">${article.content}</div>

      <div class="lhx-wx-article__actions">
        <button class="lhx-wx-btn ${favorited ? 'lhx-wx-btn--ghost' : ''}" type="button" id="wxFavBtn">
          ${W.sprite(favorited ? 'check' : 'star')}${favorited ? '已收藏' : '收藏文章'}
        </button>
        <a class="lhx-wx-btn lhx-wx-btn--line" href="chat.html?id=3">分享到聊天</a>
        <a class="lhx-wx-btn lhx-wx-btn--line" href="news.html">更多文章</a>
      </div>

      <section class="lhx-wx-article__comments">
        <h3>评论 <span style="color:#b2b2b2;font-size:12px">${commentCount} 条</span></h3>
        <div id="wxCommentList">
          ${comments.length ? comments.map(commentHtml).join('') : '<div class="lhx-wx-empty">还没有评论，来说两句吧</div>'}
        </div>
        <div class="lhx-wx-moment__reply is-open" style="margin-top:14px">
          <input type="text" id="wxCommentInput" maxlength="200" placeholder="写评论…">
          <button class="lhx-wx-btn lhx-wx-btn--s" type="button" id="wxCommentSend">发表</button>
        </div>
      </section>
    </article>`;

    bindFavorite();
    bindComment();
  }

  function commentHtml(item) {
    return `<div class="lhx-wx-comment">
      <img src="${LHX.asset(item.avatar)}" alt="">
      <div class="lhx-wx-comment__main">
        <div class="lhx-wx-comment__name">${W.escape(item.nickname)} · ${W.escape(String(item.createdAt).slice(0, 16))}</div>
        <div class="lhx-wx-comment__text">${W.escape(item.content)}</div>
      </div>
    </div>`;
  }

  function bindFavorite() {
    const btn = document.getElementById('wxFavBtn');
    btn.addEventListener('click', async () => {
      if (!W.requireLogin('登录后才能收藏文章')) return;
      btn.disabled = true;
      try {
        await LHX.fetch(favorited ? `/user/favorites/${articleId}` : '/user/favorites', {
          method: favorited ? 'DELETE' : 'POST',
          body: favorited ? undefined : JSON.stringify({ articleId }),
        });
        favorited = !favorited;
        btn.className = `lhx-wx-btn ${favorited ? 'lhx-wx-btn--ghost' : ''}`;
        btn.innerHTML = `${W.sprite(favorited ? 'check' : 'star')}${favorited ? '已收藏' : '收藏文章'}`;
        LHX.toast(favorited ? '已加入收藏' : '已取消收藏');
      } catch (error) {
        LHX.toast(error.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  }

  function bindComment() {
    const input = document.getElementById('wxCommentInput');
    const send = document.getElementById('wxCommentSend');

    async function submit() {
      const content = input.value.trim();
      if (!content) return;
      if (!W.requireLogin('登录后才能发表评论')) return;
      send.disabled = true;
      try {
        const comment = await LHX.fetch(`/articles/${articleId}/comments`, {
          method: 'POST',
          body: JSON.stringify({ content }),
        });
        const holder = document.getElementById('wxCommentList');
        if (holder.querySelector('.lhx-wx-empty')) holder.innerHTML = '';
        holder.insertAdjacentHTML('afterbegin', commentHtml({
          nickname: comment.nickname,
          avatar: comment.avatar,
          content: comment.content,
          createdAt: comment.createdAt,
        }));
        commentCount += 1;
        input.value = '';
        LHX.toast('评论发表成功');
      } catch (error) {
        LHX.toast(error.message, 'error');
      } finally {
        send.disabled = false;
      }
    }

    send.addEventListener('click', submit);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
