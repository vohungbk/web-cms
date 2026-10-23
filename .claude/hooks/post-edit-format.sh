#!/usr/bin/env bash
# Claude Code hook (PostToolUse: Edit, Write, MultiEdit)
# Formats the edited file with Prettier. Input is JSON on stdin.

input=$(cat)
file=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty' 2>/dev/null)

[[ -z "$file" || ! -f "$file" ]] && exit 0

case "$file" in
  */src/payload-types.ts | */src/migrations/* | */importMap.js | */node_modules/* | */.next/*) exit 0 ;;
  *.ts | *.tsx | *.js | *.jsx | *.mjs | *.mts | *.json | *.css | *.md | *.yml | *.yaml) ;;
  *) exit 0 ;;
esac

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
pnpm exec prettier --write "$file" > /dev/null 2>&1 || true
exit 0
