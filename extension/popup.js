/* MuseAPI-Video 账号绑定 —— popup 手动兜底
 * 如果 /bind 页面自动流程走不通，可以在这里手动填平台地址 + 绑定码。
 */

const $ = (id) => document.getElementById(id);
const CFG_KEY = 'muse_studio_bind_cfg';

// 只允许本机平台地址，或 https 开头的用户自有域名；
// http 明文外网地址和空地址直接拒绝。
function isAllowedApiAddress(api) {
  if (!api) return false;
  if (api === 'http://127.0.0.1:8787' || api === 'https://127.0.0.1:8787') return true;
  let u;
  try { u = new URL(api); } catch { return false; }
  if (u.protocol !== 'https:') return false;
  // 仅接受带域名的 https 地址，拒绝 IP/无域名等含糊形式
  return /^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(u.hostname);
}

const log = (msg, cls = '') => {
  const el = $('log');
  el.textContent = msg;
  el.className = cls;
};

(async () => {
  try {
    const saved = (await chrome.storage.local.get(CFG_KEY))[CFG_KEY] || {};
    if (saved.api) $('api').value = saved.api;
    if (saved.label) $('label').value = saved.label;
  } catch (e) { /* ignore */ }
})();

$('go').addEventListener('click', async () => {
  const api = $('api').value.trim().replace(/\/+$/, '');
  const code = $('code').value.trim();
  const label = $('label').value.trim();

  if (!api) return log('请先填平台地址', 'err');
  if (!isAllowedApiAddress(api)) return log('平台地址不合法：只允许 http(s)://127.0.0.1:8787 或 https 开头的自有域名，http 明文外网地址不允许', 'err');
  if (!code) return log('请先填绑定码', 'err');

  $('go').disabled = true;
  log('正在读取 muse.ai 的 Cookie…');

  try { await chrome.storage.local.set({ [CFG_KEY]: { api, label } }); } catch (e) { /* ignore */ }

  chrome.runtime.sendMessage({ type: 'MUSE_BIND', api, code, label }, (resp) => {
    $('go').disabled = false;
    if (chrome.runtime.lastError) return log('扩展错误：' + chrome.runtime.lastError.message, 'err');
    if (!resp) return log('扩展没有响应，重新打开这个弹窗试试', 'err');
    if (resp.ok) {
      const a = resp.data?.account || {};
      log(
        `✓ 绑定成功\n账号：${a.label || '—'}\nCookie：${resp.cookieCount} 条` +
        (resp.data?.warning ? `\n注意：${resp.data.warning}` : ''),
        'ok'
      );
    } else {
      log(`✗ ${resp.message || '绑定失败'}`, 'err');
    }
  });
});
