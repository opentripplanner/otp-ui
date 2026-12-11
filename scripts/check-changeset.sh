#!/bin/sh

base_ref=origin/master
if git show-ref --verify --quiet refs/remotes/upstream/master; then
  base_ref=upstream/master
fi

# Changesets checks the working tree, so don't let an uncommitted file satisfy it.
if ! git diff --quiet HEAD -- .changeset; then
  echo "Commit your changeset changes before pushing." >&2
  exit 1
fi

exec pnpm changeset:status --since="$base_ref"
