/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/admin-users.js
 * 说明：后台用户管理脚本（列表 / 搜索 / 角色筛选 / 分页 / 新增 / 编辑 / 删除）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const lhxAdmin = window.LHXAdmin;
  const lhxState = { page: 1, size: 8, kw: '', role: '', total: 0, editingId: 0 };

  const lhxTable = document.getElementById('lhxUserTable');
  const lhxPager = document.getElementById('lhxUserPager');
  const lhxSearch = document.getElementById('lhxUserSearch');
  const lhxRoleFilter = document.getElementById('lhxUserRoleFilter');
  const lhxForm = document.getElementById('lhxUserForm');

  async function lhxLoadList() {
    lhxTable.innerHTML = '<tr><td colspan="9"><div class="lhx-loading">正在加载用户…</div></td></tr>';
    try {
      const lhxParams = new URLSearchParams({ page: lhxState.page, size: lhxState.size });
      if (lhxState.kw) lhxParams.set('kw', lhxState.kw);
      if (lhxState.role) lhxParams.set('role', lhxState.role);

      const lhxData = await LHX.fetch(`/admin/users?${lhxParams}`);
      lhxState.total = lhxData.total;

      if (!lhxData.list.length) {
        lhxTable.innerHTML = '<tr><td colspan="9"><div class="lhx-empty" style="padding:40px 0"><h4>没有匹配的用户</h4><p>调整搜索条件或新增用户</p></div></td></tr>';
        lhxPager.innerHTML = '';
        return;
      }

      lhxTable.innerHTML = lhxData.list.map((item) => `
        <tr>
          <td>${item.id}</td>
          <td><img src="${LHX.asset(item.avatar)}" alt="头像" style="width:34px;height:34px;border-radius:50%"></td>
          <td><strong>${LHX.escape(item.username)}</strong></td>
          <td>${LHX.escape(item.nickname)}</td>
          <td>${LHX.escape(item.email || '—')}</td>
          <td>${item.role === 'admin' ? '<span class="lhx-badge lhx-badge--green">管理员</span>' : '<span class="lhx-badge">普通用户</span>'}</td>
          <td>${item.status === 1 ? '<span class="lhx-badge lhx-badge--green">正常</span>' : '<span class="lhx-badge lhx-badge--red">禁用</span>'}</td>
          <td>${LHX.formatDate(item.created_at)}</td>
          <td style="text-align:right">
            <span class="lhx-table__actions" style="justify-content:flex-end">
              <button class="lhx-btn lhx-btn--xs lhx-btn--ghost" type="button" data-edit="${item.id}">编辑</button>
              <button class="lhx-btn lhx-btn--xs lhx-btn--ghost" type="button" data-delete="${item.id}" style="color:#d33a3f">删除</button>
            </span>
          </td>
        </tr>`).join('');

      lhxTable.querySelectorAll('[data-edit]').forEach((btn) => {
        const lhxItem = lhxData.list.find((row) => row.id === Number(btn.dataset.edit));
        btn.addEventListener('click', () => lhxOpenEditor(lhxItem));
      });
      lhxTable.querySelectorAll('[data-delete]').forEach((btn) => {
        btn.addEventListener('click', () => lhxDelete(Number(btn.dataset.delete)));
      });

      lhxAdmin.pager(lhxPager, {
        total: lhxData.total,
        page: lhxState.page,
        size: lhxState.size,
        onChange: (next) => {
          lhxState.page = next;
          lhxLoadList();
        },
      });
    } catch (error) {
      lhxTable.innerHTML = `<tr><td colspan="9"><div class="lhx-empty" style="padding:40px 0"><h4>加载失败</h4><p>${LHX.escape(error.message)}</p></div></td></tr>`;
    }
  }

  function lhxOpenEditor(item) {
    lhxState.editingId = item ? item.id : 0;
    document.getElementById('lhxUserModalTitle').textContent = item ? `编辑用户 #${item.id}` : '新增用户';
    const lhxUsername = document.getElementById('lhxUserUsername');
    lhxUsername.value = item ? item.username : '';
    lhxUsername.disabled = Boolean(item);
    document.getElementById('lhxUserNickname').value = item ? item.nickname : '';
    document.getElementById('lhxUserEmail').value = item ? (item.email || '') : '';
    document.getElementById('lhxUserPassword').value = '';
    document.getElementById('lhxUserRole').value = item ? item.role : 'user';
    document.getElementById('lhxUserStatus').value = item ? String(item.status) : '1';
    document.getElementById('lhxUserPasswordTip').textContent = item
      ? '编辑时密码留空表示不修改；填写则按新密码重置'
      : '新增用户必须设置初始密码（6-20 位，含字母与数字）';
    ['lhxUserUsernameError', 'lhxUserNicknameError', 'lhxUserEmailError', 'lhxUserPasswordError'].forEach((id) => {
      document.getElementById(id).textContent = '';
    });
    lhxAdmin.openModal('lhxUserModal');
  }

  async function lhxDelete(id) {
    if (!window.confirm(`确定删除用户 #${id} 吗？其评论与收藏会被一并删除。`)) return;
    try {
      await LHX.fetch(`/admin/users/${id}`, { method: 'DELETE' });
      LHX.toast('删除成功');
      lhxLoadList();
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const lhxUser = await lhxAdmin.guard();
    if (!lhxUser) return;
    lhxAdmin.shell(lhxUser, 'users');

    document.getElementById('lhxUserAdd').addEventListener('click', () => lhxOpenEditor(null));

    lhxSearch.addEventListener('input', LHX.debounce(() => {
      lhxState.kw = lhxSearch.value.trim();
      lhxState.page = 1;
      lhxLoadList();
    }, 400));

    lhxRoleFilter.addEventListener('change', () => {
      lhxState.role = lhxRoleFilter.value;
      lhxState.page = 1;
      lhxLoadList();
    });

    lhxForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const lhxUsername = document.getElementById('lhxUserUsername').value.trim();
      const lhxNickname = document.getElementById('lhxUserNickname').value.trim();
      const lhxEmail = document.getElementById('lhxUserEmail').value.trim();
      const lhxPassword = document.getElementById('lhxUserPassword').value;
      let lhxValid = true;

      if (!lhxState.editingId && !/^[a-zA-Z][a-zA-Z0-9_]{2,15}$/.test(lhxUsername)) {
        document.getElementById('lhxUserUsernameError').textContent = '需以字母开头，3-16 位字母、数字或下划线';
        lhxValid = false;
      }
      if (!lhxNickname) {
        document.getElementById('lhxUserNicknameError').textContent = '昵称不能为空';
        lhxValid = false;
      }
      if (lhxEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lhxEmail)) {
        document.getElementById('lhxUserEmailError').textContent = '邮箱格式不正确';
        lhxValid = false;
      }
      if (!lhxState.editingId && !/^(?=.*[A-Za-z])(?=.*\d)\S{6,20}$/.test(lhxPassword)) {
        document.getElementById('lhxUserPasswordError').textContent = '密码需 6-20 位，且同时包含字母和数字';
        lhxValid = false;
      }
      if (lhxState.editingId && lhxPassword && !/^(?=.*[A-Za-z])(?=.*\d)\S{6,20}$/.test(lhxPassword)) {
        document.getElementById('lhxUserPasswordError').textContent = '新密码需 6-20 位，且同时包含字母和数字';
        lhxValid = false;
      }
      if (!lhxValid) return;

      const lhxPayload = {
        username: lhxUsername,
        nickname: lhxNickname,
        email: lhxEmail,
        password: lhxPassword,
        role: document.getElementById('lhxUserRole').value,
        status: Number(document.getElementById('lhxUserStatus').value),
      };

      const lhxSave = document.getElementById('lhxUserSave');
      lhxAdmin.setBusy(lhxSave, true, '保存中…', '保存');
      try {
        if (lhxState.editingId) {
          await LHX.fetch(`/admin/users/${lhxState.editingId}`, { method: 'PUT', body: JSON.stringify(lhxPayload) });
          LHX.toast('修改成功');
        } else {
          await LHX.fetch('/admin/users', { method: 'POST', body: JSON.stringify(lhxPayload) });
          LHX.toast('新增成功');
        }
        lhxAdmin.closeModal('lhxUserModal');
        lhxLoadList();
      } catch (error) {
        LHX.toast(error.message, 'error');
      } finally {
        lhxAdmin.setBusy(lhxSave, false, '保存中…', '保存');
      }
    });

    lhxLoadList();
  });
})();
