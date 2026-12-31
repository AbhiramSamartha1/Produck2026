#!/usr/bin/env bash

set -e

cd "$(dirname "$0")/.."

echo "Starting Proofline Backend..."

echo "Checking Docker..."
docker info > /dev/null

echo "Starting PostgreSQL and Ollama..."
docker compose up -d postgres ollama

echo "Checking Python environment..."

if [ ! -f ".venv-produck/Scripts/python.exe" ]; then
    python -m venv .venv-produck
fi

echo "Installing connector dependencies..."

./.venv-produck/Scripts/python.exe -m pip install \
    --disable-pip-version-check \
    -r scripts/requirements.txt

echo "Starting Produck MCP and FastAPI..."

exec ./.venv-produck/Scripts/python.exe scripts/connector.py
