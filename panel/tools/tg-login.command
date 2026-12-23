#!/bin/bash
A="$HOME/Library/Application Support/DZRT"
if [ ! -x "$A/tgenv/bin/python" ]; then "$A/uv" venv -q --python 3.12 "$A/tgenv" && "$A/uv" pip install -q --python "$A/tgenv/bin/python" telethon cryptg; fi
"$A/tgenv/bin/python" "$(dirname "$0")/tg_login.py"
