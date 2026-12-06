import { Router } from 'express';
import { CFG } from '../config.js';
import { apiKeyAuth } from './apikeys.js';

/**
 * 对外暴露 OpenAI 兼容接口 /v1/*，用平台的 sk- 密钥鉴权，
 * 内部转发到上游 muse2api（它才是真正驱动 muse.ai 的那层）。
 */
const r = Router();

r.use(apiKeyAuth);

// 只转发白名单路径；其他路径（尤其 /admin/*）一律拒绝，不转发到上游。
const ALLOWED_PATHS = new Set([
  '/v1/chat/completions',
  '/v1/videos',
  '/v1/images',
  '/v1/images/generations',
  '/v1/images/edits',
  '/v1/images/variations',
  '/v1/models',
]);

function isAllowedV1Path(pathname) {
  if (ALLOWED_PATHS.has(pathname)) return true;
  // /v1/videos/<id>、/v1/models/<id> 等带后缀的生图/查询路径
  return pathname.startsWith('/v1/videos/') || pathname.startsWith('/v1/images/') || pathname.startsWith('/v1/models/');
}

r.all('/*', async (req, res) => {
  const pathname = req.originalUrl.split('?')[0];
  if (!isAllowedV1Path(pathname)) {
    return res.status(404).json({
      error: { message: `路径不在白名单内：${pathname}`, type: 'path_not_allowed' },
    });
  }
  const target = CFG.museBase + req.originalUrl; // originalUrl 已含 /v1/... 与 query
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15 * 60 * 1000);

  try {
    const up = await fetch(target, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${CFG.museKey}`,
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      },
      body: hasBody ? JSON.stringify(req.body ?? {}) : undefined,
      signal: controller.signal,
    });

    const ct = up.headers.get('content-type') || 'application/json';
    res.status(up.status).set('Content-Type', ct);

    // SSE 流式直接透传
    if (ct.includes('text/event-stream') && up.body) {
      const reader = up.body.getReader();
      res.flushHeaders?.();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      res.end();
      return;
    }

    const buf = Buffer.from(await up.arrayBuffer());
    res.send(buf);
  } catch (e) {
    if (!res.headersSent) {
      res.status(502).json({
        error: { message: `上游不可用：${e.message}`, type: 'upstream_error' },
      });
    }
  } finally {
    clearTimeout(timer);
  }
});

export default r;
