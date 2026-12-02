/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/admin-comments.js
 * 说明：后台评论管理脚本（列表 / 搜索 / 状态筛选 / 分页 / 显示隐藏 / 删除）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const lhxAdmin = window.LHXAdmin;
  const lhxState = { page: 1, size: 10, kw: '', status: '', total: 0 };

  const lhxTable = document.getElementById('lhxCommentTable');
  const lhxPager = document.getElementById('lhxCommentPager');
  const lhxSearch = document.getElementById('lhxCommentSearch');
  const lhxStatusFilter = document.getElementById('lhxCommentStatusFilter');
  const lhxTotal = document.getElementById('lhxCommentTotal');

  async function lhxLoadList() {
    lhxTable.innerHTML = '<tr><td colspan="7"><div class="lhx-loading">正在加载评论…</div></td></tr>';
    try {
      const lhxParams = new URLSearchParams({ page: lhxState.page, size: lhxState.size });
      if (lhxState.kw) lhxParams.set('kw', lhxState.kw);
      if (lhxState.status !== '') lhxParams.set('status', lhxState.status);

      const lhxData = await LHX.fetch(`/admin/comments?${lhxParams}`);
      lhxState.total = lhxData.total;
      lhxTotal.textContent = `共 ${lhxData.total} 条评论`;

      if (!lhxData.list.length) {
        lhxTable.innerHTML = '<tr><td colspan="7"><div class="lhx-empty" style="padding:40px 0"><h4>没有匹配的评论</h4><p>调整搜索条件后再试</p></div></td></tr>';
        lhxPager.innerHTML = '';
        return;
      }

      lhxTable.innerHTML = lhxData.list.map((item) => `
        <tr>
          <td>${item.id}</td>
          <td><span style="display:block;max-width:420px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${LHX.escape(item.content)}">${LHX.escape(item.content)}</span></td>
          <td>
            <a href="../detail.html?id=${item.articleId}" target="_blank" style="color:var(--lhx-green-dark);display:block;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${LHX.escape(item.articleTitle)}</a>
          </td>
          <td>${LHX.escape(item.nickname)}</td>
          <td>${item.status === 1 ? '<span class="lhx-badge lhx-badge--green">显示中</span>' : '<span class="lhx-badge lhx-badge--gray">已隐藏</span>'}</td>
          <td>${LHX.escape(item.createdAt)}</td>
          <td style="text-align:right">
            <span class="lhx-table__actions" style="justify-content:flex-end">
              <button class="lhx-btn lhx-btn--xs lhx-btn--ghost" type="button" data-toggle="${item.id}" data-status="${item.status}">
                ${item.status === 1 ? '隐藏' : '显示'}
              </button>
              <button class="lhx-btn lhx-btn--xs lhx-btn--ghost" type="button" data-delete="${item.id}" style="color:#d33a3f">删除</button>
            </span>
          </td>
        </tr>`).join('');

      lhxTable.querySelectorAll('[data-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => lhxToggle(Number(btn.dataset.toggle), Number(btn.dataset.status)));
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
      lhxTable.innerHTML = `<tr><td colspan="7"><div class="lhx-empty" style="padding:40px 0"><h4>加载失败</h4><p>${LHX.escape(error.message)}</p></div></td></tr>`;
    }
  }

  async function lhxToggle(id, currentStatus) {
    const lhxNext = currentStatus === 1 ? 0 : 1;
    try {
      await LHX.fetch(`/admin/comments/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: lhxNext }),
      });
      LHX.toast(lhxNext === 1 ? '评论已恢复显示' : '评论已隐藏');
      lhxLoadList();
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  }

  async function lhxDelete(id) {
    if (!window.confirm(`确定删除评论 #${id} 吗？删除后不可恢复。`)) return;
    try {
      await LHX.fetch(`/admin/comments/${id}`, { method: 'DELETE' });
      LHX.toast('删除成功');
      if (lhxState.page > 1 && lhxState.total % lhxState.size === 1) lhxState.page -= 1;
      lhxLoadList();
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const lhxUser = await lhxAdmin.guard();
    if (!lhxUser) return;
    lhxAdmin.shell(lhxUser, 'comments');

    lhxSearch.addEventListener('input', LHX.debounce(() => {
      lhxState.kw = lhxSearch.value.trim();
      lhxState.page = 1;
      lhxLoadList();
    }, 400));

    lhxStatusFilter.addEventListener('change', () => {
      lhxState.status = lhxStatusFilter.value;
      lhxState.page = 1;
      lhxLoadList();
    });

    lhxLoadList();
  });
})();
