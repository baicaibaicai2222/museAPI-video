# .env 单独存放说明

## 原则：真实密钥只存本机，不进仓库

仓库里**只有 `.env.example` 模板**，里面全是占位符，没有任何真实密钥。
真实的 `.env` 文件永远不要提交到 Git，`.gitignore` 里已经忽略了
`.env`、`**/.env`、`*.env`，以及 `server/.env`、`upstream/muse2api/.env`。

## 真实密钥存在哪里

只存在本机这个目录下：

```
~/.museapi-video/
├── server.env      # 平台后端（server/）用的配置
└── upstream.env    # 上游 muse2api（upstream/muse2api/）用的配置
```

这两个文件**不要**复制到仓库里，**不要**发给别人，**不要**截图发出去。
丢了就按下面“重新生成”一节重建，旧的作废。

## 启动脚本怎么用它们

`scripts/museapi-video-mac.sh start` 启动时会自动做这两步：

1. 如果 `~/.museapi-video/server.env` 或 `~/.museapi-video/upstream.env`
   不存在，脚本会自动随机生成 `ADMIN_PASSWORD`、`JWT_SECRET`、`MUSE_KEY`
   三个值并写进这两个文件，**生成后只在终端显示一次**，请自己记好
   （或记在一个密码管理器里），脚本不会再显示第二次。
2. 把 `~/.museapi-video/server.env` 复制到 `server/.env`，
   把 `~/.museapi-video/upstream.env` 复制到 `upstream/muse2api/.env`。
   已存在的文件只复制、不覆盖、不改动。

## 两个文件里分别配什么

### `~/.museapi-video/server.env`（平台）

```
HOST=127.0.0.1
PORT=8787
MUSE_BASE=http://127.0.0.1:18610
MUSE_KEY=<与 upstream.env 里的 MUSE2API_KEY 完全一致的随机值>
JWT_SECRET=<随机生成的长字符串>
JWT_DAYS=1
ADMIN_EMAIL=<你的管理员邮箱，例如 admin@muse.local>
ADMIN_PASSWORD=<随机生成的密码>
ALLOW_REGISTER=0
```

### `~/.museapi-video/upstream.env`（上游）

```
MUSE2API_KEY=<与 server.env 里的 MUSE_KEY 完全一致的随机值>
MUSE2API_HOST=127.0.0.1
MUSE2API_PORT=18610
MUSE2API_CDP_PORT=19210
MUSE2API_IMAGE_TIMEOUT=240
MUSE2API_VIDEO_TIMEOUT=600
MUSE2API_CHAT_TIMEOUT=300
MUSE2API_CONCURRENCY=2
MUSE2API_KEEPALIVE_DISABLED_ACCOUNTS=0
MUSE2API_REF_IMAGE_LOCAL_FILES=0
MUSE2API_REF_IMAGE_PRIVATE_FETCH=0
```

## 数据存在哪里（作品、账号、积分记录）

重新 `git clone` 也不丢数据的关键：**数据和密钥一样，都放在仓库外面**，只存在本机 `~/.museapi-video/` 下面：

```
~/.museapi-video/
├── .env / server.env / upstream.env   # 密钥（见上）
├── data/                              # 平台数据
│   ├── studio.db                      # 用户、任务、作品记录、积分流水都在这一个库里
│   ├── media/                         # 生成好的视频/图片文件
│   └── uploads/                       # 上传的参考素材
├── upstream-data/                     # 上游数据
│   ├── accounts.json                  # 导进来的 muse.ai 账号（明文 Cookie，勿分享）
│   ├── tasks.json                     # 上游任务记录
│   ├── media/                         # 上游生成缓存
│   └── downloads/
├── server.log / upstream.log          # 运行日志
└── backups/                           # backup 命令打出来的备份
```

- 平台用 `MUSE_DATA_DIR` 指向 `~/.museapi-video/data`（不填时默认就是这个位置；仓库里已有旧数据时回退到 `server/data`）。
- 上游用 `MUSE2API_DATA_DIR` 指向 `~/.museapi-video/upstream-data`（不填时默认 `upstream/muse2api/data`）。
- 作品列表、历史记录这两个页面只读后端 `/api/jobs` 接口，没有任何本地缓存——库丢了，页面就空了，文件丢了，作品就没了。所以备份的对象就是上面这两个目录。

### 旧数据怎么迁移

第一次用新版启动脚本时，`start` 会自动检查：如果仓库里 `server/data/studio.db` 还在、而 `~/.museapi-video/data/studio.db` 还没有，就把整个 `server/data` 搬过去；上游同理（以 `accounts.json` 为准）。旧目录会改名为 `server/data.migrated-<日期>` 留底，**不会删除**。已经迁过一次后，再启动就不再动了。

### 备份与恢复

```bash
./scripts/museapi-video-mac.sh backup
```

- 打出来的包在 `~/.museapi-video/backups/museapi-video-backup-<日期>-<时间>.tar.gz`，默认只留最近 5 份，旧的自动删。
- 备份里只有数据（平台库、媒体、上游账号/任务/缓存），**不含 .env**——密钥另外保管，恢复时不用重新配密钥。
- `studio.db` 是用 SQLite 在线备份接口导出的，服务跑着也能安全备份。
- 恢复（会覆盖当前数据，先确认备份文件是对的）：

```bash
./scripts/museapi-video-mac.sh stop
tar -xzf ~/.museapi-video/backups/museapi-video-backup-<日期>-<时间>.tar.gz -C ~/.museapi-video/
./scripts/museapi-video-mac.sh start
```

建议：每次大改、加账号、攒了一批作品后都跑一次 `backup`；换电脑、重装前，先把 `~/.museapi-video/` 整个拷走。

## 最重要的三条规则

1. **MUSE_KEY 两边必须一致**：`server.env` 里的 `MUSE_KEY` 和
   `upstream.env` 里的 `MUSE2API_KEY` 必须是同一个值，否则平台调不动上游。
   启动脚本会检查两者是否一致，不一致就报错退出。
2. **ADMIN_EMAIL / ADMIN_PASSWORD 只在 `server.env` 里配**：第一次启动时
   平台用它们创建管理员。管理员一旦建好（存在 `~/.museapi-video/data/studio.db`
   里），再改 `server.env` 里的密码**不会**生效，要改密码请删库重建
   （`rm ~/.museapi-video/data/studio.db` 后重启，作品记录会一起丢，先 backup）或在平台设置里改。
3. **MUSE_KEY 是什么**：不是 muse.ai 账号，也不是任何第三方服务的 Key，
   只是平台（8787）和上游（18610）之间的一把内部暗号。平台每次调上游都
   在请求头里带它，上游验对了才办事。两边填同一个随机值即可。

## 重新生成密钥

如果 `~/.museapi-video/` 里的文件丢了或泄露了：

```bash
rm ~/.museapi-video/server.env ~/.museapi-video/upstream.env
./scripts/museapi-video-mac.sh start   # 会重新生成三项并只显示一次
```

注意：重新生成后，旧的 `~/.museapi-video/data/studio.db` 里建好的管理员不受影响，
但如果之前已经导过账号，上游的 `~/.museapi-video/upstream-data/accounts.json`
不受影响；只是平台和上游之间要重新对上同一把 MUSE_KEY。

## 扩展包不再随仓库发

`server/public/museapi-video-extension.zip` 已从仓库里删掉，不再随仓库分发。
需要扩展时，用仓库 `extension/` 目录现场加载（见下），或用
`scripts/build-extension.ps1` 现场打包。平台里的下载按钮如果还指着
`/download/museapi-video-extension.zip` 会返回 404，那是正常的，
因为这个文件已经不存在了。

扩展的正确装法：Chrome 打开 `chrome://extensions`，打开右上角
「开发者模式」，点「加载已解压的扩展程序」，选仓库里的 `extension/`
文件夹。不要从网上随便下载别人打包好的 zip。
