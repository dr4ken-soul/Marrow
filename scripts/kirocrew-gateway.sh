#!/usr/bin/env bash
# Start the Kiro Crew gateway detached from the calling shell.
cd /root/KiroCrew || exit 1
mkdir -p /root/KiroCrew/data /root/.kiro/crew/marrow
# The sandbox cannot reach *.vercel.app, so the watcher reads the local
# instance of the same Marrow deployment. The default in the app is the public
# deployment; this file is the documented operator override.
printf 'http://localhost:3000' > /root/.kiro/crew/marrow/api-base
setsid --fork bash -c 'exec ./.venv/bin/kirocrew gateway > /root/KiroCrew/data/gateway.log 2>&1' < /dev/null
echo "kiro crew gateway starting"
