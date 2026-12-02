#!/bin/sh
# SPDX-License-Identifier: MIT
# Development verification. Never pulls an image or changes the submitted repository.
set -eu
: "${TMPDIR:?Set TMPDIR to a writable scratch directory}"
: "${NODE_IMAGE:?Set NODE_IMAGE to an installed Node 22 Docker image}"
repo=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
base=$(mktemp -d "$TMPDIR/kiln-sandbox.XXXXXX")
mkdir "$base/bot" "$base/first" "$base/second"
git -C "$repo" archive HEAD | tar -x -C "$base/bot"
sudo -n chown 65534:65534 "$base/first" "$base/second"
for run in first second; do
  sudo -n docker run --rm --pull never --network none --read-only \
    --user 65534:65534 --memory 512m --cpus 1 --pids-limit 64 \
    --cap-drop ALL --security-opt no-new-privileges --workdir / \
    --mount "type=bind,source=$base/bot,target=/bot,readonly" \
    --mount "type=bind,source=$base/$run,target=/output" \
    "$NODE_IMAGE" /bin/sh -c 'exec env -i MAKEFUN_OUTPUT_DIR=/output PATH=/usr/local/bin:/usr/bin:/bin timeout 10s node /bot/main.ts'
  printf '%s: exit 0\n' "$run"
done
diff -rq "$base/first" "$base/second"
printf 'Byte-identical output trees: %s\n' "$base"
