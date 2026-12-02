/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-profile.js
 * 说明：个人中心逻辑（资料展示与修改、收藏 / 评论统计、我的评论、退出登录）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const W = window.LHXW;
  const root = document.getElementById('wxMeRoot');
  const AVATARS = [1, 2, 3, 4, 5].map((num) => `images/avatars/avatar-${num}.svg`);

  let profileUser = null;
  let selectedAvatar = '';

  function loginHtml() {
    return `<div class="lhx-wx-profile-card" style="text-align:center">
      <div class="lhx-wx-profile-card__name" style="font-size:19px">登录后查看个人中心</div>
      <p style="color:#9a9a9a;font-size:13px;margin:10px 0 22px">演示账号：demo / lhx123456，管理员：admin / lhx123456</p>
      <a class="lhx-wx-btn" href="${LHX.loginUrl()}">去登录</a>
      <a class="lhx-wx-btn lhx-wx-btn--ghost" href="register.html" style="margin-left:10px">注册新账号</a>
    </div>`;
  }

  async function load() {
    if (!LHX.getToken()) {
      root.innerHTML = loginHtml();
      return;
    }
    try {
      const [data, comments] = await Promise.all([
        LHX.fetch('/user/profile'),
        LHX.fetch('/user/comments'),
      ]);
      profileUser = data.user;
      selectedAvatar = profileUser.avatar;
      render(data.user, data.stats, comments);
    } catch (error) {
      root.innerHTML = W.emptyHtml('无法加载个人信息', error.message);
    }
  }

  function render(user, stats, comments) {
    root.innerHTML = `
      <div class="lhx-wx-me__card">
        <img id="wxMeAvatar" src="${LHX.asset(user.avatar)}" alt="我的头像">
        <div class="lhx-wx-me__info">
          <div class="lhx-wx-me__name">${W.escape(user.nickname)}</div>
          <div class="lhx-wx-me__id">微信号：${W.escape(user.username)}　·　${user.role === 'admin' ? '管理员' : '普通用户'}</div>
          <div class="lhx-wx-me__stats">
            <div class="lhx-wx-me__stat"><b>${stats.favorites}</b><span>收藏文章</span></div>
            <div class="lhx-wx-me__stat"><b>${stats.comments}</b><span>发表评论</span></div>
          </div>
        </div>
      </div>

      <div class="lhx-wx-me__grid">
        <a class="lhx-wx-me__item" href="favorites.html">
          ${W.icon('collect')}
          <span><b>我的收藏</b><p>查看收藏的公众号文章</p></span>
        </a>
        <a class="lhx-wx-me__item" href="moments.html">
          ${W.icon('compass')}
          <span><b>朋友圈</b><p>查看好友动态与评论</p></span>
        </a>
        <a class="lhx-wx-me__item" href="search.html">
          ${W.icon('read')}
          <span><b>全局搜索</b><p>检索联系人、聊天与文章</p></span>
        </a>
        ${user.role === 'admin' ? `<a class="lhx-wx-me__item" href="admin/dashboard.html">
          ${W.sprite('dashboard')}
          <span><b>后台管理</b><p>文章、分类、用户与联系人</p></span>
        </a>` : `<a class="lhx-wx-me__item" href="news.html">
          ${W.sprite('article')}
          <span><b>公众号</b><p>浏览微信生态资讯</p></span>
        </a>`}
      </div>

      <div class="lhx-wx-profile-card" style="max-width:720px;margin-top:16px">
        <div class="lhx-wx-profile-card__name" style="font-size:16px">修改资料</div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:0 16px;margin-top:16px">
          <div class="lhx-wx-field">
            <label for="wxMeNickname">昵称</label>
            <input class="lhx-wx-input" id="wxMeNickname" type="text" maxlength="16" value="${W.escape(user.nickname)}">
          </div>
          <div class="lhx-wx-field">
            <label for="wxMeEmail">邮箱</label>
            <input class="lhx-wx-input" id="wxMeEmail" type="email" value="${W.escape(user.email || '')}">
          </div>
        </div>
        <div class="lhx-wx-field">
          <label>头像</label>
          <div class="lhx-wx-me__avatars" id="wxAvatarPicker">
            ${AVATARS.map((src) => `<button type="button" data-avatar="${src}" class="${src === user.avatar ? 'is-active' : ''}"><img src="${src}" alt="头像"></button>`).join('')}
          </div>
        </div>
        <div style="display:flex;gap:10px">
          <button class="lhx-wx-btn" type="button" id="wxMeSave">保存资料</button>
          <button class="lhx-wx-btn lhx-wx-btn--ghost" type="button" id="wxMeLogout">退出登录</button>
        </div>
      </div>

      <div id="wxMyComments" style="max-width:720px;margin:26px auto 0">
        <div class="lhx-wx-panel__head" style="margin-bottom:10px">
          <div><h1 style="font-size:17px">我的评论</h1><p>共 ${comments.length} 条</p></div>
        </div>
        ${comments.length ? comments.map((item) => commentHtml(item, user)).join('') : '<div class="lhx-wx-empty">还没有发表过评论</div>'}
      </div>`;

    bind(user);
  }

  function commentHtml(item, user) {
    return `<div class="lhx-wx-comment">
      <img src="${LHX.asset(user.avatar)}" alt="">
      <div class="lhx-wx-comment__main">
        <div class="lhx-wx-comment__name">${W.escape(user.nickname)} · ${W.escape(String(item.createdAt).slice(0, 16))}</div>
        <div class="lhx-wx-comment__text">${W.escape(item.content)}</div>
        <div class="lhx-wx-comment__name" style="margin-top:4px">评论于《<a href="detail.html?id=${item.articleId}" style="color:#576b95">${W.escape(item.articleTitle)}</a>》</div>
      </div>
    </div>`;
  }

  function bind(user) {
    document.getElementById('wxAvatarPicker').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-avatar]');
      if (!btn) return;
      selectedAvatar = btn.dataset.avatar;
      document.querySelectorAll('[data-avatar]').forEach((el) => el.classList.toggle('is-active', el === btn));
    });

    document.getElementById('wxMeSave').addEventListener('click', async () => {
      const nickname = document.getElementById('wxMeNickname').value.trim();
      const email = document.getElementById('wxMeEmail').value.trim();
      if (!nickname) return LHX.toast('昵称不能为空', 'error');

      const btn = document.getElementById('wxMeSave');
      btn.disabled = true;
      try {
        const updated = await LHX.fetch('/user/profile', {
          method: 'PUT',
          body: JSON.stringify({ nickname, email, avatar: selectedAvatar }),
        });
        LHX.setAuth(LHX.getToken(), updated);
        LHX.toast('资料已更新');
        setTimeout(() => location.reload(), 500);
      } catch (error) {
        LHX.toast(error.message, 'error');
        btn.disabled = false;
      }
    });

    document.getElementById('wxMeLogout').addEventListener('click', () => {
      LHX.clearAuth();
      LHX.toast('已退出登录');
      setTimeout(() => { location.href = 'login.html'; }, 450);
    });
  }

  document.addEventListener('DOMContentLoaded', load);
})();
