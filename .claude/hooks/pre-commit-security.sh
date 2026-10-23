#!/usr/bin/env bash
# Claude Code hook (PreToolUse: Bash)
# Before a `git commit`, scan changed files for hardcoded secrets.
# Input is JSON on stdin. Exit 2 blocks the command. Matches are reported as
# file:line only, so the secret is never printed.

input=$(cat)
command=$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null)

[[ "$command" =~ git[[:space:]]+(-C[[:space:]]+[^[:space:]]+[[:space:]]+)?commit ]] || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

pattern='(api[_-]?key|secret|password|passwd|token|private[_-]?key)[A-Za-z0-9_]*[[:space:]]*[:=][[:space:]]*["'"'"'][^"'"'"']{16,}["'"'"']'
skip='^(tests/|docs/|pnpm-lock\.yaml|\.env\.example|.*\.md$)'

findings=""

# Changed tracked files (staged and unstaged) and new untracked files
files=$( { git diff HEAD --name-only 2>/dev/null; git ls-files --others --exclude-standard; } | sort -u)

while IFS= read -r file; do
  [[ -z "$file" || ! -f "$file" ]] && continue
  [[ "$file" =~ $skip ]] && continue
  hits=$(grep -nEi "$pattern" "$file" 2>/dev/null | cut -d: -f1 | tr '\n' ' ')
  [[ -n "$hits" ]] && findings+="  $file (line $hits)"$'\n'
done <<< "$files"

# Any tracked or new .env file except .env.example is a leak
envfiles=$(printf '%s\n' "$files" | grep -E '(^|/)\.env(\..+)?$' | grep -v '\.env\.example$' || true)
[[ -n "$envfiles" ]] && findings+="  env file(s) must not be committed: $envfiles"$'\n'

if [[ -n "$findings" ]]; then
  echo "Possible hardcoded secret found. Commit blocked:" >&2
  printf '%s' "$findings" >&2
  echo "Move the value to an environment variable. See .claude/rules/web-security.md." >&2
  exit 2
fi
exit 0
