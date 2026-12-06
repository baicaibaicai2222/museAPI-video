/* 只在平台的 /bind/<code> 页面上工作，其他页面一概不注入。
 * 作用：告诉绑定页“扩展已就位”，并把绑定码交给 background 去读 Cookie。
 */
(() => {
  const match = location.pathname.match(/^\/bind\/([A-Za-z0-9_-]{8,})/);
  if (!match) return;
  const code = match[1];
  document.documentElement.setAttribute('data-museapi-video-ext', '1');
  const post = (payload) => {
    window.postMessage({ source: 'museapi-video-ext', ...payload }, location.origin);
  };
  chrome.runtime.sendMessage({ type: 'MUSE_BIND_SAFE', code, label: '' }, (resp) => {
    if (chrome.runtime.lastError) {
      post({ type: 'error', message: chrome.runtime.lastError.message });
      return;
    }
    if (!resp) {
      post({ type: 'error', message: '扩展没有响应，试试重新打开这个页面' });
      return;
    }
    if (resp.ok) {
      post({
        type: 'done',
        label: resp.data?.account?.label || '',
        warning: resp.data?.warning || '',
        cookieCount: resp.cookieCount || 0,
      });
    } else {
      post({ type: 'error', message: resp.message || '绑定失败', reason: resp.error || '' });
    }
  });
})();
