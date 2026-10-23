#!/usr/bin/env bash
# Set the Status of an issue on the GitHub Projects board.
#
# Usage: set-board-status.sh <issue-number> <status> [--dry-run]
#   status: Backlog | Ready | "In progress" | "In review" | Done
#
# Uses the active gh account. It never switches accounts. IDs are looked up by
# name each time, so nothing is hardcoded. Override with BOARD_OWNER, BOARD_REPO,
# BOARD_TITLE if the board moves.

set -euo pipefail

OWNER="${BOARD_OWNER:-vohungbk}"
REPO="${BOARD_REPO:-vohungbk/web-cms}"
TITLE="${BOARD_TITLE:-Web CMS Platform}"
VALID=("Backlog" "Ready" "In progress" "In review" "Done")

issue="${1:-}"
status="${2:-}"
dry_run="no"
[[ "${3:-}" == "--dry-run" ]] && dry_run="yes"

if [[ -z "$issue" || -z "$status" || ! "$issue" =~ ^[0-9]+$ ]]; then
  echo "Usage: $0 <issue-number> <status> [--dry-run]" >&2
  echo "Status: Backlog, Ready, In progress, In review, Done" >&2
  exit 2
fi

found="no"
for s in "${VALID[@]}"; do [[ "$s" == "$status" ]] && found="yes"; done
if [[ "$found" != "yes" ]]; then
  echo "Invalid status '$status'. Valid: Backlog, Ready, In progress, In review, Done" >&2
  exit 2
fi

command -v jq > /dev/null || { echo "jq is required." >&2; exit 1; }

active=$(gh api user --jq .login 2> /dev/null || true)
if [[ "$active" != "$OWNER" ]]; then
  echo "Active gh account is '${active:-unknown}', expected '$OWNER'." >&2
  echo "Stop and ask the user. Do not run gh auth switch." >&2
  exit 3
fi

project=$(gh project list --owner "$OWNER" --format json --limit 50 \
  | jq -c --arg t "$TITLE" '.projects[] | select(.title == $t)' | head -n 1)
[[ -n "$project" ]] || { echo "Board '$TITLE' not found for $OWNER." >&2; exit 4; }
project_number=$(jq -r .number <<< "$project")
project_id=$(jq -r .id <<< "$project")

field=$(gh project field-list "$project_number" --owner "$OWNER" --format json --limit 50 \
  | jq -c '.fields[] | select(.name == "Status")')
field_id=$(jq -r .id <<< "$field")
option_id=$(jq -r --arg s "$status" '.options[] | select(.name == $s) | .id' <<< "$field")
[[ -n "$option_id" ]] || { echo "Status option '$status' not found on the board." >&2; exit 4; }

item_id=$(gh project item-list "$project_number" --owner "$OWNER" --format json --limit 1000 \
  | jq -r --argjson n "$issue" --arg r "$REPO" \
    '.items[] | select(.content.number == $n and .content.repository == $r) | .id' | head -n 1)
[[ -n "$item_id" ]] || { echo "Issue #$issue is not on board '$TITLE'." >&2; exit 4; }

if [[ "$dry_run" == "yes" ]]; then
  echo "Dry run: would set #$issue to '$status' on board '$TITLE' (project $project_number)."
  exit 0
fi

gh project item-edit --id "$item_id" --project-id "$project_id" \
  --field-id "$field_id" --single-select-option-id "$option_id" > /dev/null
echo "Set #$issue to '$status' on board '$TITLE'."
