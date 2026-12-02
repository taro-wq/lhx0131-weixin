/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-discover.js
 * 说明：发现页交互（未实现入口给出演示提示）
 */
(function () {
  'use strict';

  const LHX = window.LHX;

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-demo]').forEach((btn) => {
      btn.addEventListener('click', () => LHX.toast(`${btn.dataset.demo}为界面演示功能`));
    });
    // 发现页第一项图标缺少内容时补一个朋友圈图标
    document.querySelectorAll('.lhx-wx-discover__icon').forEach((box) => {
      if (!box.querySelector('svg')) {
        box.innerHTML = '<svg class="lhx-wx-icon" aria-hidden="true"><use href="images/icons/wechat.svg#lhx-wx-compass"></use></svg>';
      }
    });
  });
})();
