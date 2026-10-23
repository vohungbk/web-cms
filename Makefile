.PHONY: help setup

help:
	@echo "Available commands:"
	@echo "  make setup    One-time setup after clone (git hooks and dependencies)"

setup:
	@.claude/bin/setup-claude.sh
	@echo ""
	@echo "Setting up dependencies..."
	@pnpm install
	@echo "Setup complete"
