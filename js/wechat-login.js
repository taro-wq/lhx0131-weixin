/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-login.js
 * 说明：登录页逻辑（扫码 / 账号切换、图形验证码、登录接口、跳转）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const $ = (id) => document.getElementById(id);

  let captchaId = '';
  let captchaLoading = false;

  function switchTab(tab) {
    document.querySelectorAll('.lhx-wx-auth__tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === tab);
    });
    $('wxQrPanel').classList.toggle('lhx-wx-hidden', tab !== 'qr');
    $('wxLoginForm').classList.toggle('lhx-wx-hidden', tab !== 'account');
    if (tab === 'account') $('wxLoginUser').focus();
  }

  async function refreshCaptcha() {
    if (captchaLoading) return;
    captchaLoading = true;
    try {
      const data = await LHX.fetch('/captcha');
      captchaId = data.id;
      $('wxCaptchaBox').innerHTML = data.svg;
    } catch {
      $('wxCaptchaBox').textContent = '点击重试';
    } finally {
      captchaLoading = false;
    }
  }

  function targetUrl(user) {
    const param = new URLSearchParams(location.search).get('redirect');
    if (param) {
      const decoded = decodeURIComponent(param);
      if (/^[a-z-]+\.html(\?.*)?$/.test(decoded)) return decoded;
      if (/^admin\/[a-z-]+\.html$/.test(decoded) && user && user.role === 'admin') return decoded;
    }
    return 'index.html';
  }

  function init() {
    document.querySelectorAll('.lhx-wx-auth__tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    $('wxCaptchaBox').addEventListener('click', refreshCaptcha);
    refreshCaptcha();

    $('wxLoginForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const username = $('wxLoginUser').value.trim();
      const password = $('wxLoginPassword').value;
      const captchaCode = $('wxLoginCaptcha').value.trim();

      if (!username || !password) {
        LHX.toast('请输入用户名和密码', 'error');
        return;
      }
      if (!/^[A-Za-z0-9]{4}$/.test(captchaCode)) {
        LHX.toast('请输入 4 位图形验证码', 'error');
        return;
      }

      const submit = $('wxLoginSubmit');
      submit.disabled = true;
      submit.textContent = '登录中…';
      try {
        const data = await LHX.fetch('/user/login', {
          method: 'POST',
          body: JSON.stringify({ username, password, captchaId, captchaCode }),
        });
        LHX.setAuth(data.token, data.user);
        LHX.toast(`欢迎回来，${data.user.nickname}`);
        setTimeout(() => { location.href = targetUrl(data.user); }, 450);
      } catch (error) {
        LHX.toast(error.message, 'error');
        refreshCaptcha();
        $('wxLoginCaptcha').value = '';
        submit.disabled = false;
        submit.textContent = '登录';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
