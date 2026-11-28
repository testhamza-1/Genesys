#!/bin/sh
# Builds dist/bayanat-backend.zip: one package for both Lambda functions.
#   Chat function handler:      src/chat.handler
#   Discovery function handler: src/discovery.handler
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist/pkg
cp -r src package.json package-lock.json dist/pkg/
(cd dist/pkg && npm ci --omit=dev --silent)
(cd dist/pkg && zip -qr ../bayanat-backend.zip .)
rm -rf dist/pkg
ls -lh dist/bayanat-backend.zip
