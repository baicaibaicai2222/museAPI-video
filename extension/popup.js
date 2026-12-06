/* 弹窗只收两样东西：绑定码 + 备注名。
 * 平台地址不在这里填，写死本机 127.0.0.1:8787。
 */
const $ = (id) => document.getElementById(id);
const log = (msg, cls = '') => { const el = $('log'); el.textContent = msg; el.className = cls; };

$('go').addEventListener('click', async () => {
  const code = $('code').value.trim();
  const label = $('label').value.trim();
  if (!code) return log('请先填绑定码', 'err');
  $('go').disabled = true;
  log('正在读取 muse.ai 的 Cookie，只发往本机平台…');
  chrome.runtime.sendMessage({ type: 'MUSE_BIND_SAFE', code, label }, (resp) => {
    $('go').disabled = false;
    if (chrome.runtime.lastError) return log('扩展错误：' + chrome.runtime.lastError.message, 'err');
    if (!resp) return log('扩展没有响应，重新打开这个弹窗试试', 'err');
    if (resp.ok) {
      const a = resp.data?.account || {};
      log(`绑定成功\n账号：${a.label || '—'}\nCookie：${resp.cookieCount} 条`, 'ok');
    } else {
      log(`${resp.message || '绑定失败'}`, 'err');
    }
  });
});
