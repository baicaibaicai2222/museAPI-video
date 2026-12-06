import 'dotenv/config';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');

// 数据目录外置：作品、账号、积分记录、上传文件都存在这里，重新 git clone 也不丢。
// 优先级：MUSE_DATA_DIR > DATA_DIR（旧配置，兼容保留）> 仓库外默认目录。
// 仓库外默认目录不存在、且仓库内已有旧数据（老用户首次升级）时，回退到仓库内
// server/data，避免老用户升级后突然看到一个空库；Mac 启动脚本会在启动前
// 把仓库内旧数据一次性迁移到仓库外目录。
const HOME_DATA_DIR = path.join(os.homedir(), '.museapi-video', 'data');
function resolveDataDir() {
  if (process.env.MUSE_DATA_DIR) return process.env.MUSE_DATA_DIR;
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  if (fs.existsSync(HOME_DATA_DIR)) return HOME_DATA_DIR;
  if (fs.existsSync(path.join(ROOT, 'data'))) return path.join(ROOT, 'data');
  return HOME_DATA_DIR;
}

const num = (v, d) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? d : Number(v));

// 必需的敏感配置：只能从环境变量读取，没有就直接报错退出，绝不给默认值、绝不自动生成
const required = (name) => {
  const v = process.env[name];
  if (!v) {
    console.error(`[config] 缺少必需环境变量 ${name}，请在 server/.env 中设置后重新启动`);
    process.exit(1);
  }
  return v;
};

export const CFG = {
  port: num(process.env.PORT, 8787),
  host: process.env.HOST || '127.0.0.1',

  // 上游引擎 muse2api
  museBase: (process.env.MUSE_BASE || 'http://127.0.0.1:18610').replace(/\/+$/, ''),
  museKey: required('MUSE_KEY'),

  // 平台自身
  jwtSecret: required('JWT_SECRET'),
  jwtDays: num(process.env.JWT_DAYS, 1),

  dataDir: resolveDataDir(),
  publicBase: (process.env.PUBLIC_BASE || '').replace(/\/+$/, ''),

  // 定价（积分）
  price: {
    videoBase: num(process.env.PRICE_VIDEO_BASE, 10),
    videoPerSecond: num(process.env.PRICE_VIDEO_PER_SEC, 2),
    image: num(process.env.PRICE_IMAGE, 5),
  },
  signupCredits: num(process.env.SIGNUP_CREDITS, 100),

  // 允许自助注册（默认关闭，需显式设为 1 才开放）
  allowRegister: (process.env.ALLOW_REGISTER ?? '0') !== '0',

  // 默认时长/画幅
  videoDurations: [5, 6, 8, 10],
  sizes: ['16:9', '9:16', '1:1', '4:3', '3:4'],
};

export const MEDIA_DIR = path.join(CFG.dataDir, 'media');
export const DB_FILE = path.join(CFG.dataDir, 'studio.db');
