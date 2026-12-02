/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/admin-dashboard.js
 * 说明：后台仪表盘脚本（统计卡片、ECharts 折线图与饼图、阅读量排行，数据全部来自接口）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const lhxAdmin = window.LHXAdmin;

  const LHX_GREEN = '#07c160';
  const LHX_DARK = '#111418';

  function lhxRenderCards(cards) {
    const lhxBox = document.getElementById('lhxStatCards');
    lhxBox.innerHTML = `
      <div class="lhx-stat-card">
        <div class="lhx-stat-card__label">
          <svg class="lhx-icon lhx-icon--s"><use href="../images/icons/sprite.svg#lhx-i-article"></use></svg>资讯总数
        </div>
        <div class="lhx-stat-card__value">${cards.articles}</div>
        <div class="lhx-stat-card__trend">今日新增 ${cards.todayArticles} 篇 · 已发布 ${cards.published} 篇</div>
      </div>
      <div class="lhx-stat-card">
        <div class="lhx-stat-card__label">
          <svg class="lhx-icon lhx-icon--s"><use href="../images/icons/sprite.svg#lhx-i-users"></use></svg>注册用户
        </div>
        <div class="lhx-stat-card__value">${cards.users}</div>
        <div class="lhx-stat-card__trend">今日新增 ${cards.todayUsers} 位</div>
      </div>
      <div class="lhx-stat-card">
        <div class="lhx-stat-card__label">
          <svg class="lhx-icon lhx-icon--s"><use href="../images/icons/sprite.svg#lhx-i-comment"></use></svg>评论总数
        </div>
        <div class="lhx-stat-card__value">${cards.comments}</div>
        <div class="lhx-stat-card__trend">来自 ${cards.categories} 个分类</div>
      </div>
      <div class="lhx-stat-card">
        <div class="lhx-stat-card__label">
          <svg class="lhx-icon lhx-icon--s"><use href="../images/icons/sprite.svg#lhx-i-eye"></use></svg>累计阅读
        </div>
        <div class="lhx-stat-card__value">${LHX.formatNumber(cards.views)}</div>
        <div class="lhx-stat-card__trend">统计接口实时汇总</div>
      </div>`;
  }

  function lhxRenderTrend(days) {
    const lhxChart = echarts.init(document.getElementById('lhxTrendChart'));
    const lhxLabels = days.map((item) => item.date.slice(5));
    lhxChart.setOption({
      color: [LHX_GREEN, '#5b7c99'],
      tooltip: { trigger: 'axis' },
      legend: { right: 0, top: 0, itemWidth: 12, itemHeight: 8, textStyle: { fontSize: 12, color: '#5c6370' } },
      grid: { left: 8, right: 12, top: 40, bottom: 8, containLabel: true },
      xAxis: {
        type: 'category',
        data: lhxLabels,
        axisLine: { lineStyle: { color: '#ececec' } },
        axisTick: { show: false },
        axisLabel: { color: '#8a919c', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: '#f2f4f5' } },
        axisLabel: { color: '#8a919c', fontSize: 11 },
      },
      series: [
        {
          name: '新增文章',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          data: days.map((item) => item.articles),
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(7,193,96,0.26)' },
              { offset: 1, color: 'rgba(7,193,96,0)' },
            ]),
          },
          lineStyle: { width: 2.5 },
        },
        {
          name: '新增用户',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          data: days.map((item) => item.users),
          lineStyle: { width: 2, type: 'dashed' },
        },
      ],
    });
    window.addEventListener('resize', () => lhxChart.resize());
  }

  function lhxRenderPie(dist) {
    const lhxChart = echarts.init(document.getElementById('lhxPieChart'));
    lhxChart.setOption({
      color: ['#07c160', '#0a7a45', '#5bc98d', '#9bd9b9'],
      tooltip: { trigger: 'item', formatter: '{b}：{c} 篇（{d}%）' },
      legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 12, color: '#5c6370' } },
      series: [
        {
          type: 'pie',
          radius: ['46%', '68%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#fff', borderWidth: 3, borderRadius: 6 },
          label: { show: false },
          emphasis: { label: { show: true, fontSize: 13, fontWeight: 600, formatter: '{b}\n{c} 篇' } },
          data: dist,
        },
      ],
    });
    window.addEventListener('resize', () => lhxChart.resize());
  }

  function lhxRenderTop(list) {
    const lhxBody = document.getElementById('lhxTopTable');
    if (!list.length) {
      lhxBody.innerHTML = '<tr><td colspan="4"><div class="lhx-empty" style="padding:28px 0"><h4>暂无数据</h4><p>发布资讯后这里会显示阅读量排行</p></div></td></tr>';
      return;
    }
    const lhxMax = Math.max(...list.map((item) => item.views), 1);
    lhxBody.innerHTML = list.map((item, index) => `
      <tr>
        <td><span class="lhx-badge ${index < 3 ? 'lhx-badge--green' : ''}">${index + 1}</span></td>
        <td><strong>${LHX.escape(item.title)}</strong></td>
        <td>
          <div style="display:flex;align-items:center;gap:10px">
            <div style="flex:1;height:6px;border-radius:3px;background:#f1f3f4;overflow:hidden">
              <div style="width:${Math.round((item.views / lhxMax) * 100)}%;height:100%;background:var(--lhx-green)"></div>
            </div>
            <span style="font-size:12px;color:var(--lhx-text-3);width:52px;text-align:right">${LHX.formatNumber(item.views)}</span>
          </div>
        </td>
        <td style="text-align:right"><a class="lhx-btn lhx-btn--xs lhx-btn--ghost" href="../detail.html?id=${item.id}" target="_blank">查看</a></td>
      </tr>`).join('');
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const lhxUser = await lhxAdmin.guard();
    if (!lhxUser) return;
    lhxAdmin.shell(lhxUser, 'dashboard');

    try {
      const lhxData = await LHX.fetch('/admin/stat/overview');
      lhxRenderCards(lhxData.cards);
      lhxRenderTrend(lhxData.last7days);
      lhxRenderPie(lhxData.categoryDist);
      lhxRenderTop(lhxData.topArticles);
    } catch (error) {
      LHX.toast(error.message, 'error');
    }
  });
})();
