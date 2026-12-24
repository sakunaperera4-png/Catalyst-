#!/bin/sh
set -eu

root_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root_dir"

if [ "$(id -u)" -ne 0 ]; then
    echo "Run this script as root, for example: sudo $0" >&2
    exit 1
fi

url=$(cat config/includes.chroot/etc/catalyst/kiosk-url)
case "$url" in
    https://catalystos.ai.studio|https://catalystos.ai.studio/*) ;;
    *)
        echo "Kiosk URL must stay on https://catalystos.ai.studio." >&2
        exit 1
        ;;
esac

for tool in lb debootstrap xorriso mksquashfs; do
    if ! command -v "$tool" >/dev/null 2>&1; then
        echo "Missing build tool: $tool. See the README for required packages." >&2
        exit 1
    fi
done

./auto/config
lb build
