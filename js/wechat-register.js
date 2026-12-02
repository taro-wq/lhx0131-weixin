/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-register.js
 * 说明：注册页逻辑（前端校验、图形验证码、注册接口、自动登录）
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const $ = (id) => document.getElementById(id);

  const USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_]{2,15}$/;
  const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d)\S{6,20}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  let captchaId = '';

  async function refreshCaptcha() {
    try {
      const data = await LHX.fetch('/captcha');
      captchaId = data.id;
      $('wxRegCaptchaBox').innerHTML = data.svg;
    } catch {
      $('wxRegCaptchaBox').textContent = '点击重试';
    }
  }

  function init() {
    $('wxRegCaptchaBox').addEventListener('click', refreshCaptcha);
    refreshCaptcha();

    $('wxRegisterForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const username = $('wxRegUser').value.trim();
      const nickname = $('wxRegNickname').value.trim();
      const email = $('wxRegEmail').value.trim();
      const password = $('wxRegPassword').value;
      const confirm = $('wxRegConfirm').value;
      const captchaCode = $('wxRegCaptcha').value.trim();

      if (!USERNAME_RE.test(username)) return LHX.toast('用户名需以字母开头，3-16 位字母、数字或下划线', 'error');
      if (!PASSWORD_RE.test(password)) return LHX.toast('密码需 6-20 位，且同时包含字母和数字', 'error');
      if (password !== confirm) return LHX.toast('两次输入的密码不一致', 'error');
      if (email && !EMAIL_RE.test(email)) return LHX.toast('邮箱格式不正确', 'error');
      if (!/^[A-Za-z0-9]{4}$/.test(captchaCode)) return LHX.toast('请输入 4 位图形验证码', 'error');

      const submit = $('wxRegisterSubmit');
      submit.disabled = true;
      submit.textContent = '注册中…';
      try {
        const data = await LHX.fetch('/user/register', {
          method: 'POST',
          body: JSON.stringify({ username, nickname, email, password, captchaId, captchaCode }),
        });
        LHX.setAuth(data.token, data.user);
        LHX.toast('注册成功，正在进入微信');
        setTimeout(() => { location.href = 'index.html'; }, 600);
      } catch (error) {
        LHX.toast(error.message, 'error');
        refreshCaptcha();
        $('wxRegCaptcha').value = '';
        submit.disabled = false;
        submit.textContent = '注册';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
