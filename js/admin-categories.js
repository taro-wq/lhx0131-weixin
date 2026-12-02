/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/admin-categories.js
 * 说明：后台分类管理脚本（列表 / 搜索 / 分页 / 新增 / 编辑 / 删除）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const lhxAdmin = window.LHXAdmin;
  const lhxState = { page: 1, size: 8, kw: '', total: 0, editingId: 0 };

  const lhxTable = document.getElementById('lhxCategoryTable');
  const lhxPager = document.getElementById('lhxCategoryPager');
  const lhxSearch = document.getElementById('lhxCategorySearch');
  const lhxForm = document.getElementById('lhxCategoryForm');

  async function lhxLoadList() {
    lhxTable.innerHTML = '<tr><td colspan="8"><div class="lhx-loading">正在加载分类…</div></td></tr>';
    try {
      const lhxParams = new URLSearchParams({ page: lhxState.page, size: lhxState.size });
      if (lhxState.kw) lhxParams.set('kw', lhxState.kw);
      const lhxData = await LHX.fetch(`/admin/categories?${lhxParams}`);
      lhxState.total = lhxData.total;

      if (!lhxData.list.length) {
        lhxTable.innerHTML = '<tr><td colspan="8"><div class="lhx-empty" style="padding:40px 0"><h4>没有匹配的分类</h4><p>调整关键词或新增分类</p></div></td></tr>';
        lhxPager.innerHTML = '';
        return;
      }

      lhxTable.innerHTML = lhxData.list.map((item) => `
        <tr>
          <td>${item.id}</td>
          <td><strong>${LHX.escape(item.name)}</strong></td>
          <td><code style="font-size:12px;color:var(--lhx-text-2)">${LHX.escape(item.slug)}</code></td>
          <td><span style="display:block;max-width:360px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${LHX.escape(item.description || '—')}</span></td>
          <td>${item.sort}</td>
          <td><span class="lhx-badge lhx-badge--green">${item.articleCount} 篇</span></td>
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
      lhxTable.innerHTML = `<tr><td colspan="8"><div class="lhx-empty" style="padding:40px 0"><h4>加载失败</h4><p>${LHX.escape(error.message)}</p></div></td></tr>`;
    }
  }

  function lhxOpenEditor(item) {
    lhxState.editingId = item ? item.id : 0;
    document.getElementById('lhxCategoryModalTitle').textContent = item ? `编辑分类 #${item.id}` : '新增分类';
    document.getElementById('lhxCategoryName').value = item ? item.name : '';
    document.getElementById('lhxCategorySlug').value = item ? item.slug : '';
    document.getElementById('lhxCategoryDesc').value = item ? (item.description || '') : '';
    document.getElementById('lhxCategorySort').value = item ? item.sort : 0;
    ['lhxCategoryNameError', 'lhxCategorySlugError'].forEach((id) => {
      document.getElementById(id).textContent = '';
    });
    lhxAdmin.openModal('lhxCategoryModal');
  }

  async function lhxDelete(id) {
    if (!window.confirm(`确定删除分类 #${id} 吗？若分类下仍有文章将无法删除。`)) return;
    try {
      await LHX.fetch(`/admin/categories/${id}`, { method: 'DELETE' });
      LHX.toast('删除成功');
      lhxLoadList();
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const lhxUser = await lhxAdmin.guard();
    if (!lhxUser) return;
    lhxAdmin.shell(lhxUser, 'categories');

    document.getElementById('lhxCategoryAdd').addEventListener('click', () => lhxOpenEditor(null));

    lhxSearch.addEventListener('input', LHX.debounce(() => {
      lhxState.kw = lhxSearch.value.trim();
      lhxState.page = 1;
      lhxLoadList();
    }, 400));

    lhxForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const lhxName = document.getElementById('lhxCategoryName').value.trim();
      const lhxSlug = document.getElementById('lhxCategorySlug').value.trim();
      let lhxValid = true;

      if (lhxName.length < 2) {
        document.getElementById('lhxCategoryNameError').textContent = '分类名称至少 2 个字符';
        lhxValid = false;
      }
      if (!/^[a-z][a-z0-9-]{1,29}$/.test(lhxSlug)) {
        document.getElementById('lhxCategorySlugError').textContent = '需为小写字母开头，可含数字与中划线';
        lhxValid = false;
      }
      if (!lhxValid) return;

      const lhxPayload = {
        name: lhxName,
        slug: lhxSlug,
        description: document.getElementById('lhxCategoryDesc').value.trim(),
        sort: Number(document.getElementById('lhxCategorySort').value) || 0,
      };

      const lhxSave = document.getElementById('lhxCategorySave');
      lhxAdmin.setBusy(lhxSave, true, '保存中…', '保存');
      try {
        if (lhxState.editingId) {
          await LHX.fetch(`/admin/categories/${lhxState.editingId}`, { method: 'PUT', body: JSON.stringify(lhxPayload) });
          LHX.toast('修改成功');
        } else {
          await LHX.fetch('/admin/categories', { method: 'POST', body: JSON.stringify(lhxPayload) });
          LHX.toast('新增成功');
        }
        lhxAdmin.closeModal('lhxCategoryModal');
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
