#!/bin/sh
set -eu
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
python -m ziglang c++ -target wasm32-freestanding -O3 -ffast-math -fno-exceptions -nostdlib -c engine/render.cpp -o "$tmp"
python -m ziglang wasm-ld --no-entry --strip-all --export-dynamic --allow-undefined -z stack-size=1048576 "$tmp" -o dist/renderer.wasm
