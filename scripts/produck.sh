#!/bin/sh
# Run from the starter directory with "bash scripts/produck.sh".
set -eu
cd "$(dirname "$0")/.."
if [ ! -x "$HOME/.produck/bin/produck" ]; then
    echo "Start the Produck plugin on this Mac before starting Proofline."
    exit 1
fi
if [ ! -x .venv-produck/bin/python ]; then
    python3.12 -m venv .venv-produck
fi
.venv-produck/bin/python -m pip install -q --disable-pip-version-check -r scripts/requirements.txt
exec .venv-produck/bin/python scripts/connector.py
