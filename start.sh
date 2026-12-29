#!/bin/sh
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then node server.js; else python3 server.py; fi
