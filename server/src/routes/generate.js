import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../auth.js';
import { CFG, MEDIA_DIR } from '../config.js';
import {
  db, uid, now, createJob, getJob, updateJob, listJobs, addCredits, priceOf, getSettings,
} from '../db.js';
import * as muse from '../muse.js';

const r = Router();

const UPLOAD_DIR = path.join(CFG.dataDir, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
      cb(null, `${uid('up_')}${ext}`);
    },
  }),
  limits: { fileSize: 40 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    const ok = /^(image|video|audio)\//.test(file.mimetype) || file.mimetype === 'application/pdf';
    cb(ok ? null : new Error('仅支持图片 / 视频 / 音频 / PDF 参考素材'), ok);
  },
});

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.heic': 'image/heic', '.avif': 'image/avif',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
  '.pdf': 'application/pdf',
};

/** 把平台本地的参考素材转成 data URL，上游无需公网访问权限。
    上传的在 uploads/，平台已生成的作品在 media/，两个目录都找。 */
function toDataUrl(localUrl) {
  const name = path.basename(String(localUrl));
  for (const dir of [UPLOAD_DIR, MEDIA_DIR]) {
    const file = path.join(dir, name);
    if (!fs.existsSync(file)) continue;
    const ext = path.extname(file).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    const b64 = fs.readFileSync(file).toString('base64');
    return { url: `data:${mime};base64,${b64}`, mime };
  }
  return null;
}

/**
 * 把前端传来的参考素材分成 images / videos / audios。
 * 上游会按 MIME 自己再识别一次，这里分流只是为了用对字段。
 */
function normalizeRefs(list) {
  const images = [];
  const videos = [];
  const audios = [];
  if (!Array.isArray(list)) return { images, videos, audios };

  for (const item of list) {
    if (!item) continue;

    let url = null;
    let mime = null;

    if (typeof item === 'string') {
      if (item.startsWith('/uploads/') || item.startsWith('/media/')) {
        const d = toDataUrl(item);
        if (d) { url = d.url; mime = d.mime; }
      } else if (/^(https?:|data:)/i.test(item)) {
        url = item;
        const m = /^data:([^;]+)/i.exec(item);
        if (m) mime = m[1];
      }
    } else if (item.url) {
      url = item.url;
      mime = item.mime || (/^data:([^;]+)/i.exec(item.url)?.[1] ?? null);
    }

    if (!url) continue;

    // 没有 MIME 时按扩展名猜
    if (!mime) {
      const ext = path.extname(String(url).split('?')[0]).toLowerCase();
      mime = MIME[ext] || '';
    }

    if (mime.startsWith('video/')) videos.push({ url, mime });
    else if (mime.startsWith('audio/')) audios.push({ url, mime });
    else images.push({ url, mime });
  }

  return { images, videos, audios };
}

/* ------------------------------ 上传 ------------------------------ */
r.post('/upload', requireAuth, upload.array('files', 10), (req, res) => {
  const files = (req.files || []).map((f) => {
    db.prepare('INSERT INTO uploads(id, user_id, filename, mime, bytes, created_at) VALUES(?,?,?,?,?,?)')
      .run(uid('u_'), req.user.id, f.filename, f.mimetype, f.size, now());
    return { url: `/uploads/${f.filename}`, name: f.originalname, bytes: f.size, mime: f.mimetype };
  });
  if (!files.length) return res.status(400).json({ error: '没有收到文件' });
  res.json({ files });
});

/* ------------------------------ 视频 ------------------------------ */
r.post('/videos', requireAuth, async (req, res) => {
  const { prompt, duration = 5, size = '16:9', images = [], model = 'muse-video', extra = null } = req.body || {};
  if (!prompt || String(prompt).trim().length < 2) {
    return res.status(400).json({ error: '请填写画面描述' });
  }
  const dur = CFG.videoDurations.includes(Number(duration)) ? Number(duration) : 5;
  const params = { duration: dur, size: CFG.sizes.includes(size) ? size : '16:9', images, extra };
  const cost = priceOf('video', params);

  const fresh = db.prepare('SELECT credits FROM users WHERE id = ?').get(req.user.id);
  if (fresh.credits < cost) {
    return res.status(402).json({ error: `积分不足，本次需要 ${cost}，当前 ${fresh.credits}` });
  }

  const job = createJob(req.user.id, 'video', String(prompt).trim(), params, cost);
  addCredits(req.user.id, -cost, '创建视频任务', job.id);

  try {
    const refs = normalizeRefs(images);
    const payload = {
      prompt: String(prompt).trim(),
      model,
      duration: dur,
      size: params.size,
    };
    // 上游按 images / videos / audios 三个字段接收，各自列表要保持顺序
    if (refs.images.length) payload.images = refs.images;
    if (refs.videos.length) payload.videos = refs.videos;
    if (refs.audios.length) payload.audios = refs.audios;
    if (extra) payload.extra = String(extra).slice(0, 500);

    const out = await muse.createVideo(payload);
    const upstreamId = out?.id || out?.task_id;
    if (!upstreamId) throw new Error('上游未返回任务 ID');
    updateJob(job.id, { upstream_id: upstreamId, status: 'processing', progress: 15 });
    res.json({ job: getJob(job.id) });
  } catch (e) {
    updateJob(job.id, { status: 'failed', error: e.message, finished_at: Date.now() });
    addCredits(req.user.id, cost, '任务创建失败退还', job.id);
    updateJob(job.id, { refunded: 1 });
    res.status(502).json({ error: `创建任务失败：${e.message}`, refunded: true });
  }
});

/* ------------------------------ 图片 ------------------------------ */
r.post('/images', requireAuth, async (req, res) => {
  const { prompt, size = '1:1', images = [] } = req.body || {};
  if (!prompt || String(prompt).trim().length < 2) {
    return res.status(400).json({ error: '请填写提示词' });
  }
  const params = { size: CFG.sizes.includes(size) ? size : '1:1', images };
  const cost = priceOf('image', params);

  const fresh = db.prepare('SELECT credits FROM users WHERE id = ?').get(req.user.id);
  if (fresh.credits < cost) {
    return res.status(402).json({ error: `积分不足，本次需要 ${cost}，当前 ${fresh.credits}` });
  }

  const job = createJob(req.user.id, 'image', String(prompt).trim(), params, cost);
  addCredits(req.user.id, -cost, '创建图片任务', job.id);

  try {
    const refs = normalizeRefs(images);
    const payload = { prompt: String(prompt).trim(), model: 'muse-image', size: params.size };
    if (refs.images.length) payload.images = refs.images;
    if (refs.videos.length) payload.videos = refs.videos;
    if (refs.audios.length) payload.audios = refs.audios;

    const out = await muse.createImageTask(payload);
    const upstreamId = out?.id || out?.task_id;
    if (!upstreamId) throw new Error('上游未返回任务 ID');
    updateJob(job.id, { upstream_id: upstreamId, status: 'processing', progress: 10 });
    res.json({ job: getJob(job.id) });
  } catch (e) {
    updateJob(job.id, { status: 'failed', error: e.message, finished_at: Date.now() });
    addCredits(req.user.id, cost, '任务创建失败退还', job.id);
    updateJob(job.id, { refunded: 1 });
    res.status(502).json({ error: `创建任务失败：${e.message}`, refunded: true });
  }
});

/* ------------------------------ 导入已生成的作品 ------------------------------ */
/* 聊天里生成的视频/图片不在平台数据库里，作品页和画布都看不到。
   这个接口把一个已有的文件（上传或 URL）登记成一条已完成的作品，
   之后就能在作品页看到、播放，也能在画布里当参考素材用。 */
r.post('/jobs/import', requireAuth, upload.array('files', 10), async (req, res) => {
  const title = String(req.body?.title || req.body?.prompt || '导入的作品').slice(0, 200);
  const type = req.body?.type === 'image' ? 'image' : 'video';
  const url = String(req.body?.url || '').trim();
  fs.mkdirSync(MEDIA_DIR, { recursive: true });

  let fileName = null;
  if (req.files?.length) {
    const f = req.files[0];
    const ext = path.extname(f.originalname || '').toLowerCase() || (type === 'image' ? '.png' : '.mp4');
    fileName = `${uid('imp_')}${ext}`;
    fs.copyFileSync(f.path, path.join(MEDIA_DIR, fileName));
    try { fs.unlinkSync(f.path); } catch { /* ignore */ }
  } else if (url) {
    if (!/^https?:\/\//i.test(url)) return res.status(400).json({ error: '只支持 http(s) 链接导入' });
    try {
      const r2 = await fetch(url, { redirect: 'follow' });
      if (!r2.ok) return res.status(502).json({ error: `下载失败：${r2.status}` });
      const buf = Buffer.from(await r2.arrayBuffer());
      if (buf.length > 200 * 1024 * 1024) return res.status(400).json({ error: '文件超过 200MB' });
      const ct = String(r2.headers.get('content-type') || '');
      const ext = ct.startsWith('image/') ? `.${ct.split('/')[1].split(';')[0]}` : path.extname(new URL(url).pathname) || (type === 'image' ? '.png' : '.mp4');
      fileName = `${uid('imp_')}${ext}`;
      fs.writeFileSync(path.join(MEDIA_DIR, fileName), buf);
    } catch (e) {
      return res.status(502).json({ error: `下载失败：${e.message}` });
    }
  } else {
    return res.status(400).json({ error: '请上传文件或填一个视频/图片链接' });
  }

  const job = createJob(req.user.id, type, title, { size: '16:9', imported: true }, 0);
  updateJob(job.id, { status: 'completed', progress: 100, media_file: fileName, finished_at: Date.now() });
  res.json({ job: getJob(job.id) });
});

/* ------------------------------ 任务 ------------------------------ */
r.get('/jobs', requireAuth, (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(60, Math.max(1, Number(req.query.pageSize) || 24));
  const out = listJobs({
    userId: req.user.role === 'admin' && req.query.all === '1' ? null : req.user.id,
    type: req.query.type || null,
    status: req.query.status || null,
    page,
    pageSize,
  });
  res.json(out);
});

r.get('/jobs/:id', requireAuth, (req, res) => {
  const job = getJob(req.params.id);
  if (!job) return res.status(404).json({ error: '任务不存在' });
  if (job.userId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: '无权查看' });
  }
  res.json({ job });
});

r.delete('/jobs/:id', requireAuth, (req, res) => {
  const job = getJob(req.params.id);
  if (!job) return res.status(404).json({ error: '任务不存在' });
  if (job.userId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: '无权删除' });
  }
  if (job.mediaFile) {
    try { fs.unlinkSync(path.join(CFG.dataDir, 'media', job.mediaFile)); } catch { /* ignore */ }
  }
  db.prepare('DELETE FROM jobs WHERE id = ?').run(job.id);
  res.json({ ok: true });
});

/* --------------------------- 元信息 / 定价 --------------------------- */
r.get('/meta', requireAuth, (_req, res) => {
  const s = getSettings();
  res.json({
    siteName: s.siteName,
    notice: s.notice,
    durations: CFG.videoDurations,
    sizes: CFG.sizes,
    price: {
      videoBase: Number(s.priceVideoBase),
      videoPerSecond: Number(s.priceVideoPerSecond),
      image: Number(s.priceImage),
    },
  });
});

export default r;
