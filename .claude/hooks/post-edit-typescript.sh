#!/usr/bin/env bash
# Claude Code hook (PostToolUse: Edit, Write, MultiEdit)
# Runs the type check after a TypeScript file changes. Input is JSON on stdin.
# Exit 2 sends the errors back to Claude. Type errors in the middle of a multi-file
# change can be temporary; fix them before declaring the work done.

input=$(cat)
file=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty' 2>/dev/null)

case "$file" in
  *.ts | *.tsx) ;;
  *) exit 0 ;;
esac

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
output=$(pnpm exec tsc --noEmit --pretty false 2>&1)
status=$?

if [[ $status -ne 0 ]]; then
  echo "Type check failed after editing $file:" >&2
  echo "$output" | head -20 >&2
  exit 2
fi
exit 0
