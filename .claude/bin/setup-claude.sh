#!/usr/bin/env bash
# .claude/bin/setup-claude.sh
#
# One-time per-developer setup. Run: make setup

set -euo pipefail

REPO_ROOT=$(git rev-parse --show-toplevel)
cd "$REPO_ROOT"

echo "Setting up Claude Code and git hooks..."

# 1. Point git at the tracked hooks directory
git config core.hooksPath .githooks
echo " git core.hooksPath = .githooks"

# 2. Make all scripts executable
chmod +x .githooks/* 2>/dev/null || true
chmod +x .claude/hooks/*.sh 2>/dev/null || true
chmod +x .claude/bin/* 2>/dev/null || true
echo " scripts made executable"

# 3. Sanity check: claude CLI installed?
if ! command -v claude >/dev/null 2>&1; then
    echo " 'claude' CLI not found. Install: npm install -g @anthropic-ai/claude-code"
fi

# 4. Suggest local settings file
if [[ ! -f .claude/settings.local.json ]]; then
    echo ""
    echo " Consider creating .claude/settings.local.json for personal overrides."
    echo "  Ensure it's in .gitignore."
fi

echo ""
echo "Setup complete. Start Claude Code in this folder with: claude"
