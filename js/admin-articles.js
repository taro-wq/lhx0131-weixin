/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/admin-articles.js
 * 说明：后台资讯管理脚本（列表 / 搜索 / 分页 / 新增 / 编辑 / 删除）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const lhxAdmin = window.LHXAdmin;
  const lhxState = { page: 1, size: 8, kw: '', categoryId: 0, total: 0, editingId: 0 };

  const lhxTable = document.getElementById('lhxArticleTable');
  const lhxPager = document.getElementById('lhxArticlePager');
  const lhxSearch = document.getElementById('lhxArticleSearch');
  const lhxFilter = document.getElementById('lhxArticleCategoryFilter');
  const lhxForm = document.getElementById('lhxArticleForm');

  async function lhxLoadCategories() {
    const lhxData = await LHX.fetch('/categories');
    const lhxOptions = lhxData.map((item) => `<option value="${item.id}">${LHX.escape(item.name)}</option>`).join('');
    lhxFilter.innerHTML = `<option value="0">全部分类</option>${lhxOptions}`;
    document.getElementById('lhxArticleCategory').innerHTML = lhxOptions;
  }

  async function lhxLoadList() {
    lhxTable.innerHTML = '<tr><td colspan="9"><div class="lhx-loading">正在加载资讯…</div></td></tr>';
    try {
      const lhxParams = new URLSearchParams({
        page: lhxState.page,
        size: lhxState.size,
      });
      if (lhxState.kw) lhxParams.set('kw', lhxState.kw);
      if (lhxState.categoryId) lhxParams.set('categoryId', lhxState.categoryId);

      const lhxData = await LHX.fetch(`/admin/articles?${lhxParams}`);
      lhxState.total = lhxData.total;

      if (!lhxData.list.length) {
        lhxTable.innerHTML = '<tr><td colspan="9"><div class="lhx-empty" style="padding:40px 0"><h4>没有匹配的资讯</h4><p>调整搜索条件或新增一篇资讯</p></div></td></tr>';
        lhxPager.innerHTML = '';
        return;
      }

      lhxTable.innerHTML = lhxData.list.map((item) => `
        <tr>
          <td>${item.id}</td>
          <td><img class="lhx-table__thumb" src="${LHX.asset(item.cover)}" alt="封面"></td>
          <td><span class="lhx-table__title" title="${LHX.escape(item.title)}"><strong>${LHX.escape(item.title)}</strong></span></td>
          <td><span class="lhx-badge">${LHX.escape(item.categoryName || '未分类')}</span></td>
          <td>${LHX.escape(item.author)}</td>
          <td>${LHX.formatNumber(item.views)}</td>
          <td>${item.status === 1 ? '<span class="lhx-badge lhx-badge--green">已发布</span>' : '<span class="lhx-badge lhx-badge--gray">草稿</span>'}</td>
          <td>${LHX.formatDate(item.created_at)}</td>
          <td style="text-align:right">
            <span class="lhx-table__actions" style="justify-content:flex-end">
              <button class="lhx-btn lhx-btn--xs lhx-btn--ghost" type="button" data-edit="${item.id}">编辑</button>
              <button class="lhx-btn lhx-btn--xs lhx-btn--ghost" type="button" data-delete="${item.id}" style="color:#d33a3f">删除</button>
            </span>
          </td>
        </tr>`).join('');

      lhxTable.querySelectorAll('[data-edit]').forEach((btn) => {
        btn.addEventListener('click', () => lhxOpenEditor(Number(btn.dataset.edit)));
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

  function lhxFillForm(item) {
    document.getElementById('lhxArticleTitle').value = item.title || '';
    document.getElementById('lhxArticleSummary').value = item.summary || '';
    document.getElementById('lhxArticleContent').value = item.content || '';
    document.getElementById('lhxArticleAuthor').value = item.author || '微信团队';
    document.getElementById('lhxArticleCategory').value = String(item.category_id || '');
    document.getElementById('lhxArticleCover').value = item.cover || 'images/covers/cover-1.svg';
    document.getElementById('lhxArticleStatus').value = String(item.status == null ? 1 : item.status);
    ['lhxArticleTitleError', 'lhxArticleSummaryError', 'lhxArticleContentError'].forEach((id) => {
      document.getElementById(id).textContent = '';
    });
  }

  async function lhxOpenEditor(id) {
    lhxState.editingId = id || 0;
    document.getElementById('lhxArticleModalTitle').textContent = id ? `编辑资讯 #${id}` : '新增资讯';
    if (!id) {
      lhxFillForm({ author: '微信团队', cover: 'images/covers/cover-1.svg', status: 1 });
      lhxAdmin.openModal('lhxArticleModal');
      return;
    }
    try {
      const lhxItem = await LHX.fetch(`/admin/articles/${id}`);
      lhxFillForm(lhxItem);
      lhxAdmin.openModal('lhxArticleModal');
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  }

  async function lhxDelete(id) {
    if (!window.confirm(`确定删除资讯 #${id} 吗？该操作不可恢复，相关评论与收藏也会一并删除。`)) return;
    try {
      await LHX.fetch(`/admin/articles/${id}`, { method: 'DELETE' });
      LHX.toast('删除成功');
      if (lhxState.page > 1 && lhxState.total % lhxState.size === 1) lhxState.page -= 1;
      lhxLoadList();
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  }

  function lhxValidateForm() {
    let lhxValid = true;
    const lhxTitle = document.getElementById('lhxArticleTitle').value.trim();
    const lhxSummary = document.getElementById('lhxArticleSummary').value.trim();
    const lhxContent = document.getElementById('lhxArticleContent').value.trim();

    if (lhxTitle.length < 2) {
      document.getElementById('lhxArticleTitleError').textContent = '标题至少 2 个字符';
      lhxValid = false;
    }
    if (lhxSummary.length < 5) {
      document.getElementById('lhxArticleSummaryError').textContent = '摘要至少 5 个字符';
      lhxValid = false;
    }
    if (lhxContent.length < 10) {
      document.getElementById('lhxArticleContentError').textContent = '正文至少 10 个字符';
      lhxValid = false;
    }
    return lhxValid;
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const lhxUser = await lhxAdmin.guard();
    if (!lhxUser) return;
    lhxAdmin.shell(lhxUser, 'articles');
    await lhxLoadCategories();

    document.getElementById('lhxArticleAdd').addEventListener('click', () => lhxOpenEditor(0));

    lhxSearch.addEventListener('input', LHX.debounce(() => {
      lhxState.kw = lhxSearch.value.trim();
      lhxState.page = 1;
      lhxLoadList();
    }, 400));

    lhxFilter.addEventListener('change', () => {
      lhxState.categoryId = Number(lhxFilter.value) || 0;
      lhxState.page = 1;
      lhxLoadList();
    });

    lhxForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!lhxValidateForm()) return;
      const lhxPayload = {
        title: document.getElementById('lhxArticleTitle').value.trim(),
        summary: document.getElementById('lhxArticleSummary').value.trim(),
        content: document.getElementById('lhxArticleContent').value,
        categoryId: Number(document.getElementById('lhxArticleCategory').value),
        cover: document.getElementById('lhxArticleCover').value,
        author: document.getElementById('lhxArticleAuthor').value.trim() || '微信团队',
        status: Number(document.getElementById('lhxArticleStatus').value),
      };
      const lhxSave = document.getElementById('lhxArticleSave');
      lhxAdmin.setBusy(lhxSave, true, '保存中…', '保存');
      try {
        if (lhxState.editingId) {
          await LHX.fetch(`/admin/articles/${lhxState.editingId}`, { method: 'PUT', body: JSON.stringify(lhxPayload) });
          LHX.toast('修改成功');
        } else {
          await LHX.fetch('/admin/articles', { method: 'POST', body: JSON.stringify(lhxPayload) });
          LHX.toast('新增成功');
          lhxState.page = 1;
        }
        lhxAdmin.closeModal('lhxArticleModal');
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
