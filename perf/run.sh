#!/bin/bash
# Usage: ./run.sh <label> <base-url> <runs>
# Starts a FRESH emulator (never truncate a live log: that zero-fills the disk), seeds, benchmarks, reports emulator health.
cd "$(dirname "$0")"
stop_emu() { for port in 8080 9099 4400 4500 9150; do for p in $(netstat -ano | grep ":$port " | grep LISTENING | awk '{print $5}' | sort -u); do taskkill //F //PID $p >/dev/null 2>&1; done; done; }
stop_emu; sleep 3; rm -f firestore-debug.log firebase-debug.log
cp ../firestore.rules firestore.rules
nohup npx firebase emulators:start --only auth,firestore --project jadeg-money > emu.log 2>&1 &
for i in $(seq 1 120); do grep -q "All emulators ready" emu.log && break; sleep 1; done
sleep 3
node seed.mjs 2>&1 | grep seeded
JP=$(powershell -NoProfile -Command "(Get-Process java | Sort-Object CPU -Descending | Select-Object -First 1).CPU")
node bench.mjs --label "$1" --base "$2" --runs "$3" --idle 30 &
BP=$!
( while kill -0 $BP 2>/dev/null; do
    sz=$(stat -c %s firestore-debug.log 2>/dev/null || echo 0)
    if [ "$sz" -gt 200000000 ]; then echo "WATCHDOG: emulator log > 200MB, aborting bench"; kill $BP; break; fi
    sleep 3
  done ) &
wait $BP
JP2=$(powershell -NoProfile -Command "(Get-Process java | Sort-Object CPU -Descending | Select-Object -First 1).CPU")
echo "emulator health: firestore.log=$(stat -c %s firestore-debug.log) bytes, loop-msgs=$(grep -a -c 'too many pending' firestore-debug.log), java CPU-seconds during run: $(echo "$JP2 $JP" | awk '{printf "%.1f", $1-$2}')"
stop_emu
