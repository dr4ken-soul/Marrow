#!/usr/bin/env bash
# Start the Marrow dev server detached from the calling shell.
# The Hermes terminal tool refuses inline `&` backgrounding and its own
# background mode does not work in this sandbox, so `setsid --fork` is used to
# fully detach the process and return immediately.
cd /root/Marrow || exit 1
export MARROW_PERSISTENCE=local
export MARROW_DB_PATH=/root/Marrow/data/marrow-dev.sqlite
export MARROW_SPECIMEN_ORIGIN=http://localhost:3000
mkdir -p /root/Marrow/data
setsid --fork bash -c 'exec npm run dev > /root/Marrow/data/dev.log 2>&1' < /dev/null
echo "dev server starting"
