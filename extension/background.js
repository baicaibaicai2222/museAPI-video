/* 最小权限绑定扩展：只做一件事
 * 读 muse.ai 的 Cookie，POST 到本机平台。
 * 平台地址写死为 http://127.0.0.1:8787，不接受任何手动输入的地址，
 * 不读任何其他网站的 Cookie，没有 content script，不注入任何页面。
 */
const API = 'http://127.0.0.1:8787';

async function bindAccount({ code, label }) {
  const cookies = await chrome.cookies.getAll({ domain: 'muse.ai' });
  const header = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
  if (!/hatch_sess=/.test(header)) {
    return { ok: false, message: '这个浏览器里没有 muse.ai 的登录态，请先打开 https://muse.ai/ 登录。' };
  }
  const res = await fetch(`${API}/api/accounts/bind`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, cookie: header, label: label || '' }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, message: data.error || `平台返回 ${res.status}` };
  return { ok: true, data, cookieCount: cookies.length };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'MUSE_BIND_SAFE') return undefined;
  (async () => {
    try { sendResponse(await bindAccount(msg)); }
    catch (e) { sendResponse({ ok: false, message: String(e?.message || e) }); }
  })();
  return true;
});
