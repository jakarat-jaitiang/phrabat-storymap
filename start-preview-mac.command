#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Please install Node.js first: https://nodejs.org (LTS version)"
  open https://nodejs.org
  read -n 1 -s -r -p "Press any key to close"
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "Installing packages (first time only, takes 1-2 minutes)..."
  npm install
fi
echo
echo "Live preview: http://localhost:5173"
echo "Edit files in src/customize and save - the browser updates automatically."
echo "Phone/tablet frames: http://localhost:5173/devices.html"
echo "Real phone on the same Wi-Fi: open the \"Network:\" address shown below."
echo "Close this window (or press Ctrl+C) to stop the preview."
echo
npm run edit
