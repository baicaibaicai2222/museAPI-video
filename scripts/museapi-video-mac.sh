#!/bin/bash
# museAPI-video Mac 启动/停止/重启/状态脚本（重写版）
#
# 用法（在仓库根目录或任意目录，脚本会自己推导仓库根目录）：
#   ./scripts/museapi-video-mac.sh start | stop | restart | status | backup | migrate | update
#
# 以后升级就只跑这一条命令，不用再手动 git pull / npm install / 构建 / 迁移：
#   ./scripts/museapi-video-mac.sh update
# 它会按顺序做完：停服务 → 拉代码（本地改动先丢掉再拉）→ 迁移数据 →
# 自动装依赖/构建前端 → 重新启动并等健康检查通过。任何一步失败就报错退出。
#
# 首次使用前只需要一件事：
#   chmod +x scripts/museapi-video-mac.sh
# 依赖缺了 start 时自动装（server npm install、web npm install + build、
# 上游建 venv + pip install），重新 git clone 后也不用手动重装。
# 唯一需要你自己装的是 Python 3.11、Node.js 20+、Chrome 这三个系统级的东西。
#
# .env 单独存放，见仓库根目录 ENV_SETUP.md：
#   真实密钥只存在本机 ~/.museapi-video/，优先用合并版 ~/.museapi-video/.env
#   （平台 + 上游写在一个文件里，MUSE_KEY 只写一次），
#   也可以用分开的 server.env / upstream.env。
#   启动时脚本把它们拆分/复制到 server/.env 和 upstream/muse2api/.env。
#   如果这些文件都不存在，脚本会自动随机生成 ADMIN_PASSWORD、JWT_SECRET、MUSE_KEY
#   并写进合并版 ~/.museapi-video/.env，生成后只显示一次，请自己记好。
#   扩展包不再随仓库发：server/public/museapi-video-extension.zip 已删除，
#   需要扩展时从仓库 extension/ 目录现场加载已解压的扩展程序，
#   或用 scripts/build-extension.ps1 现场打包。
#
# 数据也单独存放，同样在 ~/.museapi-video/ 下面：
#   平台数据 ~/.museapi-video/data（studio.db、media、uploads）
#   上游数据 ~/.museapi-video/upstream-data（accounts.json、tasks.json、media）
#   重新 git clone 也不丢。第一次用新版启动时，脚本会自动把仓库内旧数据
#   （server/data、upstream/muse2api/data）搬过去，旧目录改名留底，不删除。
#   备份用 ./scripts/museapi-video-mac.sh backup，打包到 ~/.museapi-video/backups/。
#
# 本脚本不写任何真实密钥，不访问任何外部地址，
# 只用 curl 检查本机 127.0.0.1 的健康接口。
#
# 防 unbound variable 说明（macOS 自带 bash 3.2）：
#   本脚本只用 set -e，不用 nounset 选项；所有命名变量一律写成 ${VAR} 形式；
#   所有中文提示一律用 printf 的 %s 占位符传参，变量绝不直接嵌在中文字符串里。
#   这样变量名后面永远不会跟着中文字符，也就不会再出现
#   “line N: XXX: unbound variable” 这类错误。

set -e

# ---- 路径推导：不写死 /Users/xxx，用脚本位置推仓库根目录 ----
SCRIPT_DIR="$(cd "$(dirname "${0}")" && pwd)"
ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
HOME_DIR="${HOME}/.museapi-video"
COMBINED_ENV_HOME="${HOME_DIR}/.env"
SERVER_ENV_HOME="${HOME_DIR}/server.env"
UPSTREAM_ENV_HOME="${HOME_DIR}/upstream.env"
# 数据目录（仓库外面）：重新 git clone 也不丢作品、账号和积分记录
SERVER_DATA_HOME="${HOME_DIR}/data"
UPSTREAM_DATA_HOME="${HOME_DIR}/upstream-data"
BACKUP_DIR="${HOME_DIR}/backups"
SERVER_ENV="${ROOT}/server/.env"
UPSTREAM_ENV="${ROOT}/upstream/muse2api/.env"
UPSTREAM_LOG="${HOME_DIR}/upstream.log"
SERVER_LOG="${HOME_DIR}/server.log"
UPSTREAM_PID="${HOME_DIR}/upstream.pid"
SERVER_PID="${HOME_DIR}/server.pid"

UPSTREAM_URL="http://127.0.0.1:18610/healthz"
SERVER_URL="http://127.0.0.1:8787/api/health"

die() {
  printf '[错误] %s\n' "${*}" >&2
  exit 1
}

info() {
  printf '[信息] %s\n' "${*}"
}

# 从 env 文件里取某个键的值（不输出整文件，避免泄露密钥）
env_value() {
  local file="${1}"
  local key="${2}"
  grep -E "^${key}=" "${file}" 2>/dev/null | head -n 1 | cut -d= -f2- | tr -d '\r'
}

# 往 env 文件里补一行（没有才加，避免重复写）
ensure_env_line() {
  local file="${1}"
  local key="${2}"
  local value="${3}"
  [ -f "${file}" ] || return 0
  grep -q -E "^${key}=" "${file}" 2>/dev/null || printf '%s=%s\n' "${key}" "${value}" >> "${file}"
}

# ---- 1. 检查前置依赖 ----
check_deps() {
  if command -v python3.11 >/dev/null 2>&1; then
    PYTHON=python3.11
  elif command -v python3 >/dev/null 2>&1; then
    PYTHON=python3
    info '未找到 python3.11，改用 python3（建议装 Python 3.11）'
  else
    die '找不到 python3，请先装 Python 3.11（https://www.python.org/downloads/）'
  fi
  command -v node >/dev/null 2>&1 || die '找不到 node，请先装 Node.js 20+（https://nodejs.org/）'
  command -v npm >/dev/null 2>&1 || die '找不到 npm，请先装 Node.js 20+（https://nodejs.org/）'
  if [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ] \
    || command -v google-chrome >/dev/null 2>&1 \
    || command -v chromium >/dev/null 2>&1; then
    :
  else
    die '找不到 Chrome，请先装 Google Chrome（上游要用它驱动 muse.ai 网页端）'
  fi
}

# ---- 2. 处理 .env：不存在就生成，存在就直接复制 ----
# 优先用合并版 ~/.museapi-video/.env（一个文件，平台 + 上游都在里面）：
# 启动时按前缀拆成 server.env（不含 MUSE2API_ 开头的行）和
# upstream.env（只含 MUSE2API_ 开头的行）；如果合并版不存在，
# 再回退到分开的 server.env / upstream.env。
ensure_env() {
  mkdir -p "${HOME_DIR}"
  local generated=0
  local admin_pw=""
  local jwt_secret=""
  local muse_key=""
  local msg=""

  # 数据目录外置：老用户已有的 env 文件里还没有这两行，先补上
  ensure_env_line "${COMBINED_ENV_HOME}" 'MUSE_DATA_DIR' "${SERVER_DATA_HOME}"
  ensure_env_line "${COMBINED_ENV_HOME}" 'MUSE2API_DATA_DIR' "${UPSTREAM_DATA_HOME}"

  if [ -f "${COMBINED_ENV_HOME}" ]; then
    msg=$(printf '用合并版 %s，正在拆分成 server.env / upstream.env' "${COMBINED_ENV_HOME}")
    info "${msg}"
    grep -v -E "^MUSE2API_" "${COMBINED_ENV_HOME}" | grep -v -E "^$" > "${SERVER_ENV_HOME}"
    grep -E "^MUSE2API_" "${COMBINED_ENV_HOME}" > "${UPSTREAM_ENV_HOME}"
    # 上游的 MUSE2API_KEY 必须跟平台的 MUSE_KEY 一致：以 MUSE_KEY 为准
    local combined_key=""
    combined_key="$(env_value "${COMBINED_ENV_HOME}" MUSE_KEY)"
    if [ -n "${combined_key}" ]; then
      grep -v -E "^MUSE2API_KEY=" "${UPSTREAM_ENV_HOME}" > "${UPSTREAM_ENV_HOME}.tmp"
      printf '%s=%s\n' 'MUSE2API_KEY' "${combined_key}" >> "${UPSTREAM_ENV_HOME}.tmp"
      mv "${UPSTREAM_ENV_HOME}.tmp" "${UPSTREAM_ENV_HOME}"
    fi
    chmod 600 "${SERVER_ENV_HOME}" "${UPSTREAM_ENV_HOME}"
  fi

  # 分开版用户：直接补进各自的 env 文件
  ensure_env_line "${SERVER_ENV_HOME}" 'MUSE_DATA_DIR' "${SERVER_DATA_HOME}"
  ensure_env_line "${UPSTREAM_ENV_HOME}" 'MUSE2API_DATA_DIR' "${UPSTREAM_DATA_HOME}"

  if [ ! -f "${SERVER_ENV_HOME}" ] || [ ! -f "${UPSTREAM_ENV_HOME}" ]; then
    info '正在生成随机密钥（只显示这一次，请自己记好）'
    admin_pw="$("${PYTHON}" -c "import secrets,string; print(''.join(secrets.choice(string.ascii_letters+string.digits) for _ in range(20)))")"
    jwt_secret="$("${PYTHON}" -c "import secrets; print(secrets.token_hex(32))")"
    muse_key="m2a_$("${PYTHON}" -c "import secrets; print(secrets.token_urlsafe(32))")"
    generated=1
  fi

  if [ ! -f "${SERVER_ENV_HOME}" ]; then
    cat > "${SERVER_ENV_HOME}" <<EOF
HOST=127.0.0.1
PORT=8787
MUSE_BASE=http://127.0.0.1:18610
MUSE_KEY=${muse_key}
JWT_SECRET=${jwt_secret}
JWT_DAYS=1
ADMIN_EMAIL=admin@muse.local
ADMIN_PASSWORD=${admin_pw}
ALLOW_REGISTER=0
MUSE_DATA_DIR=${SERVER_DATA_HOME}
EOF
    chmod 600 "${SERVER_ENV_HOME}"
    msg=$(printf '已生成 %s，ADMIN_EMAIL 还是占位值，请改成你自己的邮箱' "${SERVER_ENV_HOME}")
    info "${msg}"
  fi

  if [ ! -f "${UPSTREAM_ENV_HOME}" ]; then
    # MUSE2API_KEY 必须和 server.env 里的 MUSE_KEY 一致
    local key_for_upstream=""
    key_for_upstream="$(env_value "${SERVER_ENV_HOME}" MUSE_KEY)"
    cat > "${UPSTREAM_ENV_HOME}" <<EOF
MUSE2API_KEY=${key_for_upstream}
MUSE2API_HOST=127.0.0.1
MUSE2API_PORT=18610
MUSE2API_CDP_PORT=19210
MUSE2API_DATA_DIR=${UPSTREAM_DATA_HOME}
MUSE2API_IMAGE_TIMEOUT=240
MUSE2API_VIDEO_TIMEOUT=600
MUSE2API_CHAT_TIMEOUT=300
MUSE2API_CONCURRENCY=2
MUSE2API_KEEPALIVE_DISABLED_ACCOUNTS=0
MUSE2API_REF_IMAGE_LOCAL_FILES=0
MUSE2API_REF_IMAGE_PRIVATE_FETCH=0
EOF
    chmod 600 "${UPSTREAM_ENV_HOME}"
    msg=$(printf '已生成 %s' "${UPSTREAM_ENV_HOME}")
    info "${msg}"
  fi

  # 两边 Key 必须一致，否则平台调不动上游
  local server_key=""
  local upstream_key=""
  server_key="$(env_value "${SERVER_ENV_HOME}" MUSE_KEY)"
  upstream_key="$(env_value "${UPSTREAM_ENV_HOME}" MUSE2API_KEY)"
  if [ -z "${server_key}" ]; then
    msg=$(printf 'server.env 里没有 MUSE_KEY，请检查 %s' "${SERVER_ENV_HOME}")
    die "${msg}"
  fi
  if [ -z "${upstream_key}" ]; then
    msg=$(printf 'upstream.env 里没有 MUSE2API_KEY，请检查 %s' "${UPSTREAM_ENV_HOME}")
    die "${msg}"
  fi
  if [ "${server_key}" != "${upstream_key}" ]; then
    die 'MUSE_KEY 和 MUSE2API_KEY 不一致，请把两者改成同一个值（见 ENV_SETUP.md）'
  fi

  cp "${SERVER_ENV_HOME}" "${SERVER_ENV}"
  cp "${UPSTREAM_ENV_HOME}" "${UPSTREAM_ENV}"
  chmod 600 "${SERVER_ENV}" "${UPSTREAM_ENV}"
  info '已把 ~/.museapi-video/ 下的 .env 复制到 server/.env 和 upstream/muse2api/.env'

  if [ "${generated}" = "1" ]; then
    printf '%s\n' '--------------------------------------------------'
    printf '%s\n' '本次自动生成的密钥（只显示这一次，请自己记好）：'
    printf '  %s=%s\n' 'ADMIN_PASSWORD' "${admin_pw}"
    printf '  %s=%s\n' 'JWT_SECRET' "${jwt_secret}"
    printf '  %s=%s\n' 'MUSE_KEY' "${muse_key}"
    printf '%s\n' '  （MUSE2API_KEY 与 MUSE_KEY 相同）'
    printf '%s\n' '  ADMIN_EMAIL 现在是占位值 admin@muse.local，'
    msg=$(printf '  请改 %s 里的 ADMIN_EMAIL 再重启。' "${SERVER_ENV_HOME}")
    printf '%s\n' "${msg}"
    printf '%s\n' '--------------------------------------------------'
  fi
}

# ---- 3. 准备依赖：缺什么就自动装什么，不用用户手动跑 ----
# 重新 git clone 后 node_modules / .venv / web/dist 都不在（它们不进 git），
# 所以 start 时自动补装：server 装 npm、web 装 npm 并构建、上游建 venv 并装 pip 依赖。
# 只有装失败了才报错退出。
check_prereqs() {
  local msg=""
  if [ ! -d "${ROOT}/server/node_modules" ]; then
    msg=$(printf 'server 依赖缺失，正在自动安装：%s' "${ROOT}/server")
    info "${msg}"
    (cd "${ROOT}/server" && npm install) || die "server npm install 失败，请手动在 server 目录跑 npm install 再重试"
  fi
  if [ ! -x "${ROOT}/upstream/muse2api/.venv/bin/python" ]; then
    msg=$(printf '上游虚拟环境缺失，正在自动创建并安装依赖')
    info "${msg}"
    (cd "${ROOT}/upstream/muse2api" && "${PYTHON}" -m venv .venv && ./.venv/bin/pip install -r requirements.txt) || die "上游 venv 创建或 pip install 失败，请手动跑 python3.11 -m venv upstream/muse2api/.venv 再重试"
  fi
  if [ ! -f "${ROOT}/web/dist/index.html" ]; then
    msg=$(printf '前端构建产物缺失，正在自动安装并构建：%s' "${ROOT}/web")
    info "${msg}"
    (cd "${ROOT}/web" && npm install && npm run build) || die "web npm install 或 npm run build 失败，请手动在 web 目录跑 npm install && npm run build 再重试"
  fi
}

# ---- 3b. 数据迁移（只做一次）：把仓库内旧数据搬到仓库外面 ----
# 老数据在 server/data 与 upstream/muse2api/data 里，它们不进 git，
# 删文件夹、重新 git clone 就会全丢。第一次用新版启动时，把它们搬到
# ~/.museapi-video/data 与 ~/.museapi-video/upstream-data，旧目录改名留底，不删除。
#
# 旧版 bug：服务在跑时直接 return 跳过迁移，但 ensure_env 已经把
# MUSE_DATA_DIR=~/.museapi-video/data 写进 .env，平台启动后读的是外面
# 那个空目录，旧作品就“看不见”了——不是删了，是读错了地方。
# 所以这里不再静默跳过：只要外面没有、仓库里有，就一定要迁；
# 迁之前先把占端口的旧进程停掉，停不掉就报错退出，绝不跳过。
migrate_data() {
  local msg=""
  local ts=""
  local count=""
  local server_needed=0
  local upstream_needed=0
  # 保险判断：外面没有、仓库里有，就一定要迁，不受“服务在跑”影响
  if [ ! -f "${SERVER_DATA_HOME}/studio.db" ] && [ -f "${ROOT}/server/data/studio.db" ]; then
    server_needed=1
  fi
  if [ ! -f "${UPSTREAM_DATA_HOME}/accounts.json" ] && [ -f "${ROOT}/upstream/muse2api/data/accounts.json" ]; then
    upstream_needed=1
  fi
  if [ "${server_needed}" = "0" ] && [ "${upstream_needed}" = "0" ]; then
    info '没有需要迁移的旧数据'
    return 0
  fi
  # 要迁移就先停服务：先按 pid 文件停，再按端口清掉之前手动启动的进程
  kill_pidfile "${SERVER_PID}" '平台'
  kill_pidfile "${UPSTREAM_PID}" '上游'
  kill_port 18610 '上游'
  kill_port 8787 '平台'
  sleep 1
  # 停不掉就报错退出，让用户先手动 stop，绝不静默跳过迁移
  if port_healthy "${SERVER_URL}" || port_healthy "${UPSTREAM_URL}"; then
    msg=$(printf '旧服务停不掉，无法安全迁移数据，请先手动跑 %s stop 再重试' "${0}")
    die "${msg}"
  fi
  ts="$(date +%Y%m%d-%H%M%S)"
  if [ "${server_needed}" = "1" ]; then
    count="$(find "${ROOT}/server/data" -type f 2>/dev/null | wc -l | tr -d ' ')"
    mkdir -p "${SERVER_DATA_HOME}"
    cp -R "${ROOT}/server/data/." "${SERVER_DATA_HOME}/"
    if [ ! -f "${SERVER_DATA_HOME}/studio.db" ]; then
      msg=$(printf '平台旧数据复制失败，目标目录没有 studio.db，请检查磁盘空间和权限：%s' "${SERVER_DATA_HOME}")
      die "${msg}"
    fi
    mv "${ROOT}/server/data" "${ROOT}/server/data.migrated-${ts}"
    msg=$(printf '已迁移平台旧数据 %s 个文件到 %s，旧目录改名为 server/data.migrated-%s（留底，未删除）' "${count}" "${SERVER_DATA_HOME}" "${ts}")
    info "${msg}"
  fi
  if [ "${upstream_needed}" = "1" ]; then
    count="$(find "${ROOT}/upstream/muse2api/data" -type f 2>/dev/null | wc -l | tr -d ' ')"
    mkdir -p "${UPSTREAM_DATA_HOME}"
    cp -R "${ROOT}/upstream/muse2api/data/." "${UPSTREAM_DATA_HOME}/"
    if [ ! -f "${UPSTREAM_DATA_HOME}/accounts.json" ]; then
      msg=$(printf '上游旧数据复制失败，目标目录没有 accounts.json，请检查磁盘空间和权限：%s' "${UPSTREAM_DATA_HOME}")
      die "${msg}"
    fi
    mv "${ROOT}/upstream/muse2api/data" "${ROOT}/upstream/muse2api/data.migrated-${ts}"
    msg=$(printf '已迁移上游旧数据 %s 个文件到 %s，旧目录改名为 upstream/muse2api/data.migrated-%s（留底，未删除）' "${count}" "${UPSTREAM_DATA_HOME}" "${ts}")
    info "${msg}"
  fi
}

# ---- 3c. 备份：把仓库外的数据打成带日期的 tar.gz ----
# 只备份数据（平台库 + 媒体 + 上游账号/任务/缓存），不备份 .env（密钥另外保管）。
# studio.db 用 SQLite 在线备份接口导出，服务跑着也能安全备份；
# 其余文件直接拷贝。默认只留最近 5 份。
do_backup() {
  local ts=""
  local staging=""
  local outfile=""
  local msg=""
  ts="$(date +%Y%m%d-%H%M%S)"
  mkdir -p "${BACKUP_DIR}"
  staging="$(mktemp -d)"
  mkdir -p "${staging}/data" "${staging}/upstream-data"
  if [ -f "${SERVER_DATA_HOME}/studio.db" ]; then
    if command -v python3 >/dev/null 2>&1; then
      python3 -c 'import sqlite3,sys; sqlite3.connect(sys.argv[1]).backup(sqlite3.connect(sys.argv[2]))' "${SERVER_DATA_HOME}/studio.db" "${staging}/data/studio.db" 2>/dev/null || cp "${SERVER_DATA_HOME}/studio.db" "${staging}/data/studio.db"
    else
      cp "${SERVER_DATA_HOME}/studio.db" "${staging}/data/studio.db"
    fi
  fi
  if [ -d "${SERVER_DATA_HOME}/media" ]; then
    cp -R "${SERVER_DATA_HOME}/media" "${staging}/data/"
  fi
  if [ -d "${SERVER_DATA_HOME}/uploads" ]; then
    cp -R "${SERVER_DATA_HOME}/uploads" "${staging}/data/"
  fi
  if [ -d "${UPSTREAM_DATA_HOME}" ]; then
    cp -R "${UPSTREAM_DATA_HOME}/." "${staging}/upstream-data/"
  fi
  outfile="${BACKUP_DIR}/museapi-video-backup-${ts}.tar.gz"
  (cd "${staging}" && tar -czf "${outfile}" data upstream-data)
  rm -rf "${staging}"
  # 只留最近 5 份，旧的自动删掉
  ls -t "${BACKUP_DIR}"/museapi-video-backup-*.tar.gz 2>/dev/null | tail -n +6 | xargs rm -f 2>/dev/null || true
  msg=$(printf '备份完成：%s' "${outfile}")
  info "${msg}"
  info '恢复方法：先 stop，再 tar -xzf 备份文件 -C ~/.museapi-video/，再 start（会覆盖当前数据）'
}

pid_alive() {
  local pidfile="${1}"
  local pid=""
  [ -f "${pidfile}" ] || return 1
  pid="$(cat "${pidfile}" 2>/dev/null)"
  [ -n "${pid}" ] && kill -0 "${pid}" 2>/dev/null
}

wait_health() {
  local url="${1}"
  local name="${2}"
  local tries=0
  local msg=""
  while [ "${tries}" -lt 60 ]; do
    if curl -fsS --max-time 2 "${url}" >/dev/null 2>&1; then
      msg=$(printf '%s 健康检查通过：%s' "${name}" "${url}")
      info "${msg}"
      return 0
    fi
    tries=$((tries + 1))
    sleep 1
  done
  msg=$(printf '%s 60 秒内健康检查没通过，请看日志：%s 或 %s' "${name}" "${UPSTREAM_LOG}" "${SERVER_LOG}")
  die "${msg}"
}

# 端口是否已有健康服务在跑（比如之前手动启动的进程，pid 文件里没有它）
# 是就直接复用，不再重复启动，避免 EADDRINUSE
port_healthy() {
  curl -fsS --max-time 2 "${1}" >/dev/null 2>&1
}

# 杀掉占用指定端口的进程（macOS 用 lsof），只在确认要重新启动时调用
kill_port() {
  local port="${1}"
  local name="${2}"
  local pid=""
  local msg=""
  if command -v lsof >/dev/null 2>&1; then
    for pid in $(lsof -ti ":${port}" 2>/dev/null || true); do
      kill "${pid}" 2>/dev/null || true
      msg=$(printf '已停掉占用 %s 的旧 %s 进程，pid 是 %s' "${port}" "${name}" "${pid}")
      info "${msg}"
    done
  fi
}

do_start() {
  local msg=""
  local pid=""
  check_deps
  ensure_env
  migrate_data
  check_prereqs

  # ---- 先起上游 ----
  if pid_alive "${UPSTREAM_PID}"; then
    pid="$(cat "${UPSTREAM_PID}")"
    msg=$(printf '上游已在运行，pid 是 %s，跳过启动' "${pid}")
    info "${msg}"
  elif port_healthy "${UPSTREAM_URL}"; then
    info '上游已在运行（端口 18610 已有服务在跑，可能是之前手动启动的），直接复用，跳过启动'
  else
    # 端口被占但服务不健康：先清掉占端口的旧进程，再启动
    kill_port 18610 '上游'
    info '正在启动上游（127.0.0.1:18610）'
    (cd "${ROOT}/upstream/muse2api" && nohup ./.venv/bin/python -m uvicorn app:app --host 127.0.0.1 --port 18610 > "${UPSTREAM_LOG}" 2>&1 & echo ${!} > "${UPSTREAM_PID}")
    sleep 2
    if ! pid_alive "${UPSTREAM_PID}"; then
      msg=$(printf '上游启动失败，请看日志：%s' "${UPSTREAM_LOG}")
      die "${msg}"
    fi
    wait_health "${UPSTREAM_URL}" '上游'
  fi

  # ---- 再起平台 ----
  if pid_alive "${SERVER_PID}"; then
    pid="$(cat "${SERVER_PID}")"
    msg=$(printf '平台已在运行，pid 是 %s，跳过启动' "${pid}")
    info "${msg}"
  elif port_healthy "${SERVER_URL}"; then
    info '平台已在运行（端口 8787 已有服务在跑，可能是之前手动启动的），直接复用，跳过启动'
  else
    kill_port 8787 '平台'
    info '正在启动平台（127.0.0.1:8787）'
    (cd "${ROOT}/server" && nohup node src/index.js > "${SERVER_LOG}" 2>&1 & echo ${!} > "${SERVER_PID}")
    sleep 2
    if ! pid_alive "${SERVER_PID}"; then
      msg=$(printf '平台启动失败，请看日志：%s' "${SERVER_LOG}")
      die "${msg}"
    fi
    wait_health "${SERVER_URL}" '平台'
  fi

  printf '%s\n' '--------------------------------------------------'
  printf '%s\n' '启动完成：'
  printf '%s\n' '  平台：http://127.0.0.1:8787'
  printf '%s\n' '  上游：http://127.0.0.1:18610/healthz'
  msg=$(printf '  平台数据：%s' "${SERVER_DATA_HOME}")
  printf '%s\n' "${msg}"
  msg=$(printf '  上游数据：%s' "${UPSTREAM_DATA_HOME}")
  printf '%s\n' "${msg}"
  msg=$(printf '  日志：%s / %s' "${UPSTREAM_LOG}" "${SERVER_LOG}")
  printf '%s\n' "${msg}"
  printf '%s\n' '--------------------------------------------------'
}

kill_pidfile() {
  local pidfile="${1}"
  local name="${2}"
  local pid=""
  local msg=""
  if [ -f "${pidfile}" ]; then
    pid="$(cat "${pidfile}" 2>/dev/null)"
    if [ -n "${pid}" ] && kill -0 "${pid}" 2>/dev/null; then
      kill "${pid}" 2>/dev/null || true
      msg=$(printf '已停止 %s，pid 是 %s' "${name}" "${pid}")
      info "${msg}"
    fi
    rm -f "${pidfile}"
  fi
}

do_stop() {
  local p=""
  local msg=""
  kill_pidfile "${SERVER_PID}" '平台'
  kill_pidfile "${UPSTREAM_PID}" '上游'
  # 兜底：只杀匹配 18610 / 8787 的本项目进程，不碰用户别的 node/python
  for p in $(pgrep -f "uvicorn app:app --host 127.0.0.1 --port 18610" 2>/dev/null || true); do
    kill "${p}" 2>/dev/null || true
    msg=$(printf '已停止上游兜底进程，pid 是 %s' "${p}")
    info "${msg}"
  done
  for p in $(pgrep -f "node src/index.js" 2>/dev/null || true); do
    # 只杀在仓库 server 目录下跑的那一个
    if ps -o args= -p "${p}" 2>/dev/null | grep -q "${ROOT}/server"; then
      kill "${p}" 2>/dev/null || true
      msg=$(printf '已停止平台兜底进程，pid 是 %s' "${p}")
      info "${msg}"
    fi
  done
  # 再按端口清一次：之前手动启动的进程 pid 文件里没有，上面可能漏掉
  kill_port 18610 '上游'
  kill_port 8787 '平台'
  info '已停止'
}

# ---- 一键升级：一台命令做完停服务、拉代码、迁移数据、装依赖、重启 ----
# 顺序：1 stop → 2 git pull → 3 迁移数据 → 4 装依赖/构建 → 5 start。
# 任何一步失败就报错退出，并说清楚是哪一步、该看哪个日志，绝不静默跳过。
# 注意：git pull 会替换脚本文件本身，所以拉完代码后用 exec 重新执行新版
# 脚本继续后半段（_update_after_pull），避免旧脚本边跑边被覆盖。
do_update() {
  local msg=""
  local commit=""
  printf '%s\n' '========== 一键升级开始 =========='
  printf '%s\n' '第 1 步：停掉上游和平台'
  do_stop
  printf '%s\n' '第 2 步：拉取最新代码'
  if [ ! -d "${ROOT}/.git" ]; then
    msg=$(printf '这不是 git 仓库（没有 %s/.git），无法拉代码；请重新 git clone 一份再跑 update' "${ROOT}")
    die "${msg}"
  fi
  command -v git >/dev/null 2>&1 || die '找不到 git，请先装 git 再跑 update'
  # 本地改动会挡住 git pull：远程 fork 是权威的，先丢掉本地改动再拉
  # 不用 git checkout -- .（在某些 Mac 仓库里会报 pathspec '.' did not match），
  # 改用 git reset --hard origin/main，更稳；如果远端分支名不是 main，再回退到 checkout。
  if [ -n "$(git -C "${ROOT}" status --porcelain 2>/dev/null)" ]; then
    info '本地有改动会挡住拉代码，先丢掉本地改动（远程 fork 是权威版本）'
    git -C "${ROOT}" fetch origin 2>/dev/null || true
    if ! git -C "${ROOT}" reset --hard origin/main 2>/dev/null; then
      git -C "${ROOT}" checkout -- . || die '丢掉本地改动失败，请手动跑 git reset --hard origin/main 再重试 update'
    fi
  fi
  # 本地有未推送的提交时 pull --ff-only 会失败（历史已分叉）：远程 fork 是权威的，
  # 先同步到远程版本再拉。未推送的本地提交会被丢掉——它的内容若已推上去了就不会丢。
  git -C "${ROOT}" fetch origin 2>/dev/null || true
  if ! git -C "${ROOT}" merge-base --is-ancestor HEAD origin/main 2>/dev/null; then
    info '本地分支和远程已分叉，先同步到远程版本（远程 fork 是权威版本）'
    git -C "${ROOT}" reset --hard origin/main || die '同步到远程版本失败，请手动跑 git reset --hard origin/main 再重试 update'
  fi
  git -C "${ROOT}" pull --ff-only || die '第 2 步 git pull 失败：请检查网络，或手动跑 git pull 看具体报错'
  commit="$(git -C "${ROOT}" rev-parse --short HEAD 2>/dev/null || true)"
  msg=$(printf '已拉到最新代码，当前 commit 是 %s' "${commit}")
  info "${msg}"
  printf '%s\n' '第 3-5 步：用新版脚本继续（迁移数据、装依赖、重启）'
  # reset --hard 会把脚本的可执行权限刷回 git 里存的 644，所以这里先补上再 exec；
  # 万一还是执行不了，改用 bash 显式调用，不再报 Permission denied。
  chmod +x "${0}" 2>/dev/null || true
  if [ -x "${0}" ]; then
    exec "${0}" _update_after_pull
  else
    exec bash "${0}" _update_after_pull
  fi
}

# update 被 exec 续跑的后半段：新版脚本从这里继续，顺序是
# ensure_env → migrate_data → check_prereqs → 启动上游 → 启动平台。
# do_start() 本身就是这个顺序，这里直接复用它，不另写一份。
do_update_after_pull() {
  printf '%s\n' '第 3 步：迁移数据（把仓库内旧数据搬到 ~/.museapi-video/）'
  check_deps
  ensure_env
  migrate_data
  printf '%s\n' '第 4 步：重新构建前端（代码已更新，旧构建产物不能再用）'
  # 注意：不能只在 dist 缺失时才构建——拉了新代码后旧 dist 还在，
  # 不重建的话页面一直跑的是旧前端（比如画布里看不到新加的上传视频按钮）。
  (cd "${ROOT}/web" && npm install && npm run build) || die '第 4 步 web 构建失败，请手动在 web 目录跑 npm install && npm run build 再重试'
  check_prereqs
  printf '%s\n' '第 5 步：启动上游和平台'
  # do_start 会再跑一次 check_deps / ensure_env / migrate_data / check_prereqs，
  # 它们都是幂等的（已存在就跳过），这里直接复用整段启动逻辑，不拆开写两份。
  do_start
  printf '%s\n' '========== 一键升级完成 =========='
}

do_status() {
  local pid=""
  printf '%s\n' '上游：'
  if pid_alive "${UPSTREAM_PID}"; then
    pid="$(cat "${UPSTREAM_PID}")"
    printf '  %s %s\n' '运行中，pid 是' "${pid}"
  else
    printf '%s\n' '  已停'
  fi
  if curl -fsS --max-time 2 "${UPSTREAM_URL}" >/dev/null 2>&1; then
    printf '  %s %s\n' '健康检查：通过' "${UPSTREAM_URL}"
  else
    printf '  %s %s\n' '健康检查：不通' "${UPSTREAM_URL}"
  fi
  printf '%s\n' '平台：'
  if pid_alive "${SERVER_PID}"; then
    pid="$(cat "${SERVER_PID}")"
    printf '  %s %s\n' '运行中，pid 是' "${pid}"
  else
    printf '%s\n' '  已停'
  fi
  if curl -fsS --max-time 2 "${SERVER_URL}" >/dev/null 2>&1; then
    printf '  %s %s\n' '健康检查：通过' "${SERVER_URL}"
  else
    printf '  %s %s\n' '健康检查：不通' "${SERVER_URL}"
  fi
}

usage() {
  printf '用法：%s start | stop | restart | status | backup | migrate | update\n' "${0}"
  printf '%s\n' '  start   先起上游（18610），再起平台（8787）'
  printf '%s\n' '  stop    停掉上游和平台'
  printf '%s\n' '  restart stop 再 start'
  printf '%s\n' '  status  报上游和平台的运行状态和健康检查结果'
  printf '%s\n' '  backup  把数据打成带日期的 tar.gz，放到 ~/.museapi-video/backups/'
  printf '%s\n' '  migrate 只做数据迁移，不启动服务（把仓库内旧数据搬到 ~/.museapi-video/）'
  printf '%s\n' '  update  一键升级：停服务 → 拉代码 → 迁移数据 → 装依赖/构建 → 重启'
  exit 1
}

case "${1:-}" in
  start)   do_start ;;
  stop)    do_stop ;;
  restart) do_stop; sleep 1; do_start ;;
  status)  do_status ;;
  backup)  do_backup ;;
  migrate) migrate_data ;;
  update)  do_update ;;
  _update_after_pull) do_update_after_pull ;;
  *)       usage ;;
esac
