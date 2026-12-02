/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/admin-contacts.js
 * 说明：后台联系人管理（列表 / 搜索 / 类型筛选 / 分页 / 新增 / 编辑 / 删除）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const lhxAdmin = window.LHXAdmin;
  const lhxState = { page: 1, size: 8, kw: '', kind: '', editingId: 0 };

  const lhxTable = document.getElementById('lhxContactTable');
  const lhxPager = document.getElementById('lhxContactPager');
  const lhxSearch = document.getElementById('lhxContactSearch');
  const lhxKindFilter = document.getElementById('lhxContactKindFilter');
  const lhxForm = document.getElementById('lhxContactForm');

  const LHX_KIND_LABEL = { person: '好友', group: '群聊', official: '公众号', helper: '系统助手' };

  async function lhxLoadList() {
    lhxTable.innerHTML = '<tr><td colspan="10"><div class="lhx-loading">正在加载联系人…</div></td></tr>';
    try {
      const lhxParams = new URLSearchParams({ page: lhxState.page, size: lhxState.size });
      if (lhxState.kw) lhxParams.set('kw', lhxState.kw);
      if (lhxState.kind) lhxParams.set('kind', lhxState.kind);

      const lhxData = await LHX.fetch(`/admin/contacts?${lhxParams}`);
      if (!lhxData.list.length) {
        lhxTable.innerHTML = '<tr><td colspan="10"><div class="lhx-empty" style="padding:40px 0"><h4>没有匹配的联系人</h4><p>调整搜索条件或新增联系人</p></div></td></tr>';
        lhxPager.innerHTML = '';
        return;
      }

      lhxTable.innerHTML = lhxData.list.map((item) => `
        <tr>
          <td>${item.id}</td>
          <td><img src="${LHX.asset(item.avatar)}" alt="头像" style="width:34px;height:34px;border-radius:6px"></td>
          <td><strong>${LHX.escape(item.remark || item.nickname)}</strong><br><small style="color:#999">${LHX.escape(item.nickname)}</small></td>
          <td>${LHX.escape(item.wechat_id)}</td>
          <td><span class="lhx-badge${item.kind === 'group' ? ' lhx-badge--green' : ''}">${LHX_KIND_LABEL[item.kind] || item.kind}</span></td>
          <td>${item.kind === 'group' ? `${item.member_count} 人` : LHX.escape(item.region || '—')}</td>
          <td>${item.conversationCount}</td>
          <td>${LHX.escape(item.letter)}</td>
          <td>${item.starred === 1 ? '<span class="lhx-badge lhx-badge--green">星标</span>' : '—'}</td>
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
        btn.addEventListener('click', () => lhxDelete(Number(btn.dataset.delete), btn.closest('tr').querySelector('strong').textContent));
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
      lhxTable.innerHTML = `<tr><td colspan="10"><div class="lhx-empty" style="padding:40px 0"><h4>加载失败</h4><p>${LHX.escape(error.message)}</p></div></td></tr>`;
    }
  }

  function lhxOpenEditor(item) {
    lhxState.editingId = item ? item.id : 0;
    document.getElementById('lhxContactModalTitle').textContent = item ? `编辑联系人 #${item.id}` : '新增联系人';
    document.getElementById('lhxContactNickname').value = item ? item.nickname : '';
    document.getElementById('lhxContactRemark').value = item ? (item.remark || '') : '';
    document.getElementById('lhxContactWechatId').value = item ? item.wechat_id : '';
    document.getElementById('lhxContactKind').value = item ? item.kind : 'person';
    document.getElementById('lhxContactAvatar').value = item ? item.avatar : 'images/avatars/avatar-1.svg';
    document.getElementById('lhxContactMemberCount').value = item ? item.member_count : 0;
    document.getElementById('lhxContactRegion').value = item ? (item.region || '') : '';
    document.getElementById('lhxContactSignature').value = item ? (item.signature || '') : '';
    document.getElementById('lhxContactTags').value = item ? (item.tags || '') : '';
    document.getElementById('lhxContactLetter').value = item ? item.letter : '#';
    document.getElementById('lhxContactStarred').value = item ? String(item.starred) : '0';
    lhxAdmin.openModal('lhxContactModal');
  }

  async function lhxDelete(id, name) {
    if (!window.confirm(`确定删除「${name}」吗？其会话与聊天记录会被一并删除。`)) return;
    try {
      await LHX.fetch(`/admin/contacts/${id}`, { method: 'DELETE' });
      LHX.toast('删除成功');
      lhxLoadList();
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const lhxUser = await lhxAdmin.guard();
    if (!lhxUser) return;
    lhxAdmin.shell(lhxUser, 'contacts');

    document.getElementById('lhxContactAdd').addEventListener('click', () => lhxOpenEditor(null));

    lhxSearch.addEventListener('input', LHX.debounce(() => {
      lhxState.kw = lhxSearch.value.trim();
      lhxState.page = 1;
      lhxLoadList();
    }, 400));

    lhxKindFilter.addEventListener('change', () => {
      lhxState.kind = lhxKindFilter.value;
      lhxState.page = 1;
      lhxLoadList();
    });

    lhxForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const lhxPayload = {
        nickname: document.getElementById('lhxContactNickname').value.trim(),
        remark: document.getElementById('lhxContactRemark').value.trim(),
        wechatId: document.getElementById('lhxContactWechatId').value.trim(),
        kind: document.getElementById('lhxContactKind').value,
        avatar: document.getElementById('lhxContactAvatar').value,
        memberCount: Number(document.getElementById('lhxContactMemberCount').value) || 0,
        region: document.getElementById('lhxContactRegion').value.trim(),
        signature: document.getElementById('lhxContactSignature').value.trim(),
        tags: document.getElementById('lhxContactTags').value.trim(),
        letter: document.getElementById('lhxContactLetter').value,
        starred: Number(document.getElementById('lhxContactStarred').value),
      };
      if (!lhxPayload.nickname) return LHX.toast('昵称不能为空', 'error');
      if (!lhxPayload.wechatId) return LHX.toast('微信号不能为空', 'error');

      const lhxSave = document.getElementById('lhxContactSave');
      lhxAdmin.setBusy(lhxSave, true, '保存中…', '保存');
      try {
        if (lhxState.editingId) {
          await LHX.fetch(`/admin/contacts/${lhxState.editingId}`, { method: 'PUT', body: JSON.stringify(lhxPayload) });
          LHX.toast('修改成功');
        } else {
          await LHX.fetch('/admin/contacts', { method: 'POST', body: JSON.stringify(lhxPayload) });
          LHX.toast('新增成功');
        }
        lhxAdmin.closeModal('lhxContactModal');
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
