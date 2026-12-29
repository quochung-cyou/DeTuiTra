#!/bin/bash
# Local Firebase emulators (auth + firestore) with a disk guard.
#   ./emu.sh start   fresh emulator + seed, plus a watchdog that stops it if its logs pass LIMIT_MB
#   ./emu.sh stop    stop the emulator and delete its logs
# Why: the emulator logs every Firestore listener open/close, and long sessions of verify/bench runs
# grew the debug logs past 12 GB. Logs are now capped and removed on stop.
cd "$(dirname "$0")"
LIMIT_MB=${LIMIT_MB:-300}

stop_emu() {
  for port in 8080 9099 4400 4500 9150; do
    for p in $(netstat -ano | grep ":$port " | grep LISTENING | awk '{print $5}' | sort -u); do taskkill //F //PID "$p" >/dev/null 2>&1; done
  done
}
clean_logs() { sleep 2; rm -f firebase-debug.log firestore-debug.log emu.log; }

case "$1" in
  start)
    stop_emu; sleep 3; clean_logs
    cp ../firestore.rules firestore.rules
    nohup npx firebase emulators:start --only auth,firestore --project jadeg-money > emu.log 2>&1 &
    for i in $(seq 1 120); do grep -q "All emulators ready" emu.log 2>/dev/null && break; sleep 1; done
    sleep 3
    node seed.mjs 2>&1 | grep seeded
    # watchdog: stop + clean when any log exceeds the limit (checked every 5 s)
    ( while sleep 5; do
        big=$(find . -maxdepth 1 \( -name 'firebase-debug.log' -o -name 'firestore-debug.log' -o -name 'emu.log' \) -size +${LIMIT_MB}M 2>/dev/null | head -1)
        if [ -n "$big" ]; then echo "emu watchdog: $big > ${LIMIT_MB}MB, stopping emulator"; stop_emu; clean_logs; break; fi
        netstat -ano | grep -q ":8080 .*LISTENING" || break
      done ) > /dev/null 2>&1 &
    ;;
  stop) stop_emu; clean_logs ;;
  *) echo "usage: $0 start|stop"; exit 1 ;;
esac
