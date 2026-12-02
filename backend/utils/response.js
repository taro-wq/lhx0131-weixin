/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/utils/response.js
 * 说明：统一接口响应格式 { code, message, data }
 */

/** 成功响应 */
function lhxOk(res, data = null, message = 'ok') {
  return res.json({ code: 0, message, data });
}

/** 失败响应：code 同时作为 HTTP 状态码（400/401/403/404/500） */
function lhxFail(res, code = 400, message = '请求失败') {
  const lhxStatus = [400, 401, 403, 404, 409, 500].includes(code) ? code : 400;
  return res.status(lhxStatus).json({ code, message, data: null });
}

/** 数字参数安全解析 */
function lhxInt(value, fallback = 0, min = -Infinity, max = Infinity) {
  const lhxNum = Number.parseInt(value, 10);
  if (Number.isNaN(lhxNum)) return fallback;
  return Math.min(max, Math.max(min, lhxNum));
}

/** 字符串参数清洗（去空格、限长） */
function lhxStr(value, maxLength = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

module.exports = { lhxOk, lhxFail, lhxInt, lhxStr };
