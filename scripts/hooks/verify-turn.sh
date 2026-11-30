#!/usr/bin/env bash
# Stop hook: typecheck and run the tests related to what changed this turn.
#
# Exits 2 with the failure on stderr, which is how a Stop hook surfaces a
# problem to Claude (exit 0 sends stderr only to the debug log, where Claude
# never sees it).
#
# Usage:
#   verify-turn.sh                       # reads the hook payload from stdin
#   verify-turn.sh --files a.ts b.tsx    # explicit list, used by the tests
set -uo pipefail

ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
cd "$ROOT" || exit 0

files=()
if [[ "${1:-}" == "--files" ]]; then
  shift
  files=("$@")
else
  payload="$(cat)"

  # Claude Code sets stop_hook_active when it is already continuing because of a
  # Stop hook. Re-running then risks a loop, so bail out.
  active="$(printf '%s' "$payload" | node -e '
    let raw = "";
    process.stdin.on("data", (c) => (raw += c));
    process.stdin.on("end", () => {
      try {
        process.stdout.write(JSON.parse(raw)?.stop_hook_active ? "1" : "");
      } catch {
        process.stdout.write("");
      }
    });
  ' 2>/dev/null)"
  [[ -n "$active" ]] && exit 0

  # Everything uncommitted, staged or not, plus untracked.
  dirty=()
  while IFS= read -r line; do
    [[ -n "$line" && -f "$line" ]] && dirty+=("$line")
  done < <(git status --porcelain --untracked-files=all 2>/dev/null | awk '{ print $NF }')

  # Only check what changed since the last turn ended. Checking every
  # uncommitted file made every reply — even "hi" — wait on a full typecheck
  # and test run while work sat uncommitted. The snapshot lives in .git so it
  # is never committed.
  state="${VERIFY_TURN_STATE:-$(git rev-parse --git-dir 2>/dev/null)/claude-verify-turn.state}"
  snapshot=""
  if [[ ${#dirty[@]} -gt 0 ]]; then
    snapshot="$(paste -d ' ' <(git hash-object -- "${dirty[@]}" 2>/dev/null) <(printf '%s\n' "${dirty[@]}"))"
  fi
  had_state=0
  [[ -f "$state" ]] && had_state=1
  previous="$(cat "$state" 2>/dev/null || true)"
  printf '%s\n' "$snapshot" > "$state" 2>/dev/null

  # First run: record a baseline rather than checking the whole backlog.
  [[ $had_state -eq 1 ]] || exit 0

  while IFS= read -r line; do
    [[ -n "$line" ]] && files+=("${line#* }")
  done < <(comm -13 <(printf '%s\n' "$previous" | sort) <(printf '%s\n' "$snapshot" | sort))
fi

# Only TypeScript changes are worth a typecheck and a test run.
ts_files=()
for f in "${files[@]:-}"; do
  case "$f" in
    src/*.ts | src/*.tsx | src/**/*.ts | src/**/*.tsx | tests/*.ts | tests/*.tsx | tests/**/*.ts | tests/**/*.tsx)
      [[ -f "$f" ]] && ts_files+=("$f")
      ;;
  esac
done

# Nothing relevant changed: stay out of the way. This is the common case and
# must cost nothing.
[[ ${#ts_files[@]} -gt 0 ]] || exit 0

failures=""
tsc_bin="${VERIFY_TURN_TSC:-./node_modules/.bin/tsc}"
jest_bin="${VERIFY_TURN_JEST:-./node_modules/.bin/jest}"

# Type errors count in the app's own code (a change can break a caller) and in
# the files changed — not in an untouched test elsewhere, which would turn
# every turn red over something it never touched. `npm run validate` checks all.
if ! typecheck_output="$("$tsc_bin" --noEmit 2>&1)"; then
  relevant="$(printf '%s\n' "$typecheck_output" | awk -v changed="${ts_files[*]}" '
    BEGIN { n = split(changed, list, " "); for (i = 1; i <= n; i++) keep[list[i]] = 1 }
    /^[^ ].*\([0-9]+,[0-9]+\): error / {
      file = $0; sub(/\(.*/, "", file)
      show = (file ~ /^src\// || file in keep)
    }
    show { print }
  ')"
  [[ -n "$relevant" ]] && failures+="Typecheck failed:\n${relevant}\n\n"
fi

if ! test_output="$("$jest_bin" --findRelatedTests "${ts_files[@]}" \
  --passWithNoTests --silent --ci 2>&1)"; then
  failures+="Related tests failed:\n${test_output}\n\n"
fi

if [[ -n "$failures" ]]; then
  {
    printf 'Turn verification failed. Fix these before finishing.\n\n'
    printf '%b' "$failures"
    printf 'Changed files checked: %s\n' "${ts_files[*]}"
  } >&2
  exit 2
fi

exit 0
