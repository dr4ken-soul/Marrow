#!/usr/bin/env bash
# Build Kiro Crew from source in the background (the Hermes terminal tool
# refuses inline `&` and its own background mode does not work in this sandbox).
cd /root/KiroCrew || exit 1
mkdir -p /root/KiroCrew/data
setsid --fork bash -c 'exec make build > /root/KiroCrew/data/build.log 2>&1' < /dev/null
echo "kiro crew build started"
