#!/usr/bin/env sh
# Regenerate everything. Requires Python 3.9+ and Pillow (pip install pillow).
# Usage: sh source/build_all.sh path/to/makerspace/preview.png
set -e
cd "$(dirname "$0")/generator"
python3 build_sprites.py
python3 build_data.py
python3 build_previews.py "$1"
python3 build_ora.py
python3 validate.py
