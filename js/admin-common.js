/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/admin-common.js
 * 说明：后台公共脚本（管理员鉴权拦截、账号信息、弹窗、分页、退出登录）
 */
(function () {
  'use strict';

  const LHX = window.LHX;

  /** 后台鉴权：未登录或非管理员一律拦截，请求服务端二次校验角色 */
  async function lhxAdminGuard() {
    const lhxUser = LHX.getUser();
    if (!LHX.getToken() || !lhxUser || lhxUser.role !== 'admin') {
      const lhxBack = `admin/${location.pathname.split('/').pop()}`;
      location.replace(`../login.html?redirect=${encodeURIComponent(lhxBack)}`);
      return null;
    }
    try {
      const lhxData = await LHX.fetch('/user/profile');
      if (lhxData.user.role !== 'admin') {
        LHX.toast('当前账号无管理员权限', 'error');
        setTimeout(() => { location.href = '../profile.html'; }, 800);
        return null;
      }
      LHX.setAuth(LHX.getToken(), lhxData.user);
      return lhxData.user;
    } catch (error) {
      LHX.toast(error.message, 'error');
      return null;
    }
  }

  /** 初始化后台外壳：账号信息、退出按钮、侧边栏高亮 */
  function lhxAdminShell(user, activePage) {
    const lhxName = document.getElementById('lhxAdminName');
    const lhxAvatar = document.getElementById('lhxAdminAvatar');
    if (lhxName) lhxName.textContent = user.nickname;
    if (lhxAvatar) lhxAvatar.src = LHX.asset(user.avatar);

    document.querySelectorAll('.lhx-admin__link').forEach((link) => {
      link.classList.toggle('is-active', link.dataset.page === activePage);
    });

    const lhxLogout = document.getElementById('lhxAdminLogout');
    if (lhxLogout) {
      lhxLogout.addEventListener('click', () => {
        if (!window.confirm('确定退出登录吗？')) return;
        LHX.clearAuth();
        location.href = '../index.html';
      });
    }
  }

  function lhxOpenModal(id) {
    const lhxModal = document.getElementById(id);
    if (!lhxModal) return;
    lhxModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function lhxCloseModal(id) {
    const lhxModal = document.getElementById(id);
    if (!lhxModal) return;
    lhxModal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function lhxBindModal() {
    document.querySelectorAll('.lhx-modal').forEach((modal) => {
      modal.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => lhxCloseModal(modal.id));
      });
      const lhxMask = modal.querySelector('.lhx-modal__mask');
      if (lhxMask) lhxMask.addEventListener('click', () => lhxCloseModal(modal.id));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        document.querySelectorAll('.lhx-modal.is-open').forEach((modal) => lhxCloseModal(modal.id));
      }
    });
  }

  /** 表格分页：上一页 / 下一页 + 统计信息 */
  function lhxAdminPager(container, options) {
    if (!container) return;
    const { total, page, size, onChange } = options;
    const lhxPages = Math.max(1, Math.ceil(total / size));
    container.innerHTML = `
      <span>共 ${total} 条记录 · 第 ${page} / ${lhxPages} 页</span>
      <span style="display:flex;gap:8px">
        <button class="lhx-page-btn" type="button" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>上一页</button>
        <button class="lhx-page-btn" type="button" data-page="${page + 1}" ${page >= lhxPages ? 'disabled' : ''}>下一页</button>
      </span>`;
    container.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lhxTarget = Number(btn.dataset.page);
        if (lhxTarget >= 1 && lhxTarget <= lhxPages && lhxTarget !== page) onChange(lhxTarget);
      });
    });
  }

  function lhxSetBusy(button, busy, busyText, normalText) {
    if (!button) return;
    button.disabled = busy;
    button.textContent = busy ? busyText : normalText;
  }

  window.LHXAdmin = {
    guard: lhxAdminGuard,
    shell: lhxAdminShell,
    openModal: lhxOpenModal,
    closeModal: lhxCloseModal,
    bindModal: lhxBindModal,
    pager: lhxAdminPager,
    setBusy: lhxSetBusy,
  };

  document.addEventListener('DOMContentLoaded', () => {
    lhxBindModal();
  });
})();
