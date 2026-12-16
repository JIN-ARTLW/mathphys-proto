# shared by the hooks in this folder (sourced, not run)

# 학습부 (content) = these paths. Everything else is 구동부 (engine).
CONTENT_RE='^(content/|CONTENT_GUIDE\.md$)'

fail() { echo "✗ $*" >&2; exit 1; }

# hooks may start without Node on PATH (fresh install, GUI git clients)
if ! command -v node >/dev/null 2>&1; then
  for d in "/c/Program Files/nodejs" "/usr/local/bin" "/opt/homebrew/bin"; do
    [ -x "$d/node" ] || [ -x "$d/node.exe" ] && PATH="$d:$PATH"
  done
  export PATH
fi

cd "$(git rev-parse --show-toplevel)" || exit 1

BIN=node_modules/.bin
[ -x "$BIN/tsx" ] || fail "node_modules가 없어요 — npm ci 를 먼저 실행하세요"
