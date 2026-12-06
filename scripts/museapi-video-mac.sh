#!/bin/bash
# museAPI-video Mac 启动/停止/重启/状态脚本（重写版）
#
# 用法（在仓库根目录或任意目录，脚本会自己推导仓库根目录）：
#   ./scripts/museapi-video-mac.sh start | stop | restart | status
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
  printf '用法：%s start | stop | restart | status\n' "${0}"
  printf '%s\n' '  start   先起上游（18610），再起平台（8787）'
  printf '%s\n' '  stop    停掉上游和平台'
  printf '%s\n' '  restart stop 再 start'
  printf '%s\n' '  status  报上游和平台的运行状态和健康检查结果'
  exit 1
}

case "${1:-}" in
  start)   do_start ;;
  stop)    do_stop ;;
  restart) do_stop; sleep 1; do_start ;;
  status)  do_status ;;
  *)       usage ;;
esac
