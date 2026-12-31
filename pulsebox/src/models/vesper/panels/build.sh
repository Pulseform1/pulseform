#!/bin/bash
# makes panels.wasm from main.blood. wants Blood 0.0.28 (github.com/anomalyco/blood), clang and wasm-ld. panels.wasm is kept in the repository, so the game can be built without any of them
set -e; cd "$(dirname "$0")"; export PATH="$HOME/.blood/bin:$PATH"; blood check .; blood build panels.root --target wasm32-unknown-unknown --emit cdylib --opt 3 -o panels.wasm; chmod 644 panels.wasm
