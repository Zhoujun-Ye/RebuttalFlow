#!/bin/sh
set -eu
cd "$(dirname "$0")/.."

# Vite copies public/ verbatim, including files ignored by Git.
untracked=$(git ls-files --others -- public)
if [ -n "$untracked" ]; then
  echo "Remove or commit untracked files in website/public before deploying." >&2
  exit 1
fi
unsafe=$(find dist -iname .git -o -type l)
if [ ! -s dist/index.html ] || [ ! -d dist/assets ] || [ ! -s dist/mark.svg ] ||
   [ ! -s dist/third-party-licenses.txt ] || [ -e dist/inspector ] ||
   [ -n "$unsafe" ]; then
  echo "Incomplete or unsafe website build; refusing to publish." >&2
  exit 1
fi
