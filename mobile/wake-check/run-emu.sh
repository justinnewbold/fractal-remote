#!/usr/bin/env bash
# FOR .github/workflows/wake-check.yml ONLY. An emulator is up, and app.apk is
# the app with the stand-ins in (tweak.mjs). What it asks of a real Android:
#
#   1. The phone locked: the service is in the foreground, of the connected-
#      device type, with the app off the screen.
#   2. In Android's deepest sleep (deviceidle force-idle, off the charger),
#      with the watch just used: the app's timers go on and its connection
#      stays up.
#   3. The watch unused for a while: the timers stop and the wake lock goes,
#      so the phone may sleep; the service is still there.
#   4. A tap from the watch then: answered yes, heard by the JavaScript, and
#      the timers and the connection come back.
#   5. The watch unused for the whole time: the service goes by itself.
#   6. Locked and unlocked over and over, quickly: no crash, the same process.
#   7. THE CHECK TRIED ON ITSELF: with the player's switch off, locked, there
#      is no service and the timers stop. If they went on, 2 would prove
#      nothing.
#
# The hour is two minutes here and the ten minutes awake is forty seconds.
# No pipefail: `adb logcat -d | grep -q` ends adb with a broken pipe the moment
# grep has found its line, and a line found would then read as one missing.
set -u
pkg=cloud.newbold.fractalremote
out=wake; mkdir -p "$out"
bad=0
ok() { echo "ok    $1"; echo "- ok: $1" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"; }
no() { echo "::error::$1"; echo "- **NO: $1**" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"; bad=1; }
is() { if eval "$2"; then ok "$1"; else no "$1"; fi; }

node mobile/wake-check/echo.cjs > "$out/echo.txt" 2>&1 &
echo_pid=$!
trap 'kill $echo_pid 2>/dev/null; adb logcat -d > '"$out"'/log.txt 2>/dev/null; adb logcat -b crash -d > '"$out"'/crash.txt 2>/dev/null' EXIT

# A mark in the phone's own log, and everything of ours since it.
mark() { adb shell log -t wakecheck "MARK $1"; sleep 1; }
since() { adb logcat -d -v epoch | tr -d '\r' | sed -n "/MARK $1\$/,\$p" | grep -E 'wakecheck|FractalWear'; }
ticks() { since "$1" | grep -c "wakecheck tick"; }
echoes() { since "$1" | grep -o "echoes [0-9]*" | sed -n '1p;$p' | awk '{print $2}' | paste -sd' ' | awk '{print $2 - $1}'; }
service() { adb shell dumpsys activity services "$pkg" | tr -d '\r' | grep -A40 "WearStay" ; }
up() { service | grep -q "isForeground=true"; }
lock_held() { adb shell dumpsys power | grep -q "PARTIAL_WAKE_LOCK.*FractalRemote:watch"; }
ask() { adb shell am broadcast -a wakecheck.CMD --es json "$1" > /dev/null; sleep "${2:-2}"; }
pid() { adb shell pidof "$pkg" | tr -d '\r'; }
wait_for() { for _ in $(seq "$2"); do if eval "$1"; then return 0; fi; sleep 1; done; return 1; }

adb logcat -G 16M
adb install -r app.apk > /dev/null || { no "the app would not install"; exit 1; }
adb logcat -c
adb shell svc power stayon false
# Android 12 and later make any alarm's lateness ten minutes at least; here the two-minute hour ends in seconds (tweak.mjs).
adb shell device_config put alarm_manager min_window 1000 || true
adb shell am start -W -n "$pkg/.MainActivity" > /dev/null
wait_for 'adb logcat -d | grep -q "wakecheck tick"' 90 || { no "the stand-in never started"; adb logcat -d | tail -80; exit 1; }
adb logcat -d | grep "wakecheck module"
is "the app's half is there and says it wakes for its watch" 'adb logcat -d | grep -q "wakecheck module there wakes true"'
wait_for 'adb logcat -d | grep -q "wakecheck socket open"' 30 || no "the stand-in's connection never opened, so nothing below could be judged"
first="$(pid)"

mark screen; ask on-screen
is "on the screen, a tap is answered yes and heard" 'since screen | grep -q "answered on-screen true" && since screen | grep -q "heard on-screen"'
is "on the screen there is no service" '! up'

adb shell input keyevent 223; sleep 4
is "1. locked: the service is in the foreground" 'up'
service | tee "$out/service.txt" | grep -E "isForeground|types|foregroundServiceType" | head -4
is "1. locked: the app is off the screen" 'since screen | tail -3 | grep -q "background"'

adb shell dumpsys battery unplug > /dev/null
adb shell dumpsys deviceidle force-idle; sleep 2
mark deep; sleep 15
n=$(ticks deep); e=$(echoes deep)
echo "deep sleep: $n ticks and $e echoes in 15 s; device idle: $(adb shell dumpsys deviceidle get deep | tr -d '\r')"
is "2. in deep sleep the timers go on ($n in 15 s)" '[ "$n" -ge 12 ]'
is "2. and the connection stays up ($e answers)" '[ "${e:-0}" -ge 10 ]'
is "2. and the phone is held awake" 'lock_held'

sleep 30; mark quiet; sleep 12
n=$(ticks quiet)
is "3. unused for a while, the timers stop ($n in 12 s)" '[ "$n" -le 1 ]'
is "3. and the phone may sleep" '! lock_held'
is "3. and the service is still there" 'up'

mark tap; ask tap 12
since tap | head -20
n=$(ticks tap); e=$(echoes tap)
is "4. a tap is answered yes" 'since tap | grep -q "answered tap true"'
is "4. and heard by the app" 'since tap | grep -q "heard tap"'
is "4. and the timers run again ($n in 12 s)" '[ "$n" -ge 8 ]'
is "4. and the connection is up again ($e answers)" '[ "${e:-0}" -ge 5 ]'

mark over
# Out of the deepest sleep first, by the charger: letting go of the force alone leaves some Androids in it, where every app's alarm waits for the next pause.
adb shell dumpsys deviceidle unforce > /dev/null
adb shell dumpsys battery reset > /dev/null
wait_for 'adb shell dumpsys deviceidle get deep | grep -q ACTIVE' 20
echo "device idle now: $(adb shell dumpsys deviceidle get deep | tr -d '\r')"
wait_for '! up' 260 || { echo "the alarm, as Android has it:"; adb shell dumpsys alarm | tr -d '\r' | grep -B2 -A8 "FractalWear" | head -40; }
is "5. unused for the whole time, the service goes by itself" '! up'
since over | grep "FractalWear" | tail -3
is "5. and says so in the log" 'since over | grep -q "no longer kept going for the watch: the watch has not been used"'

adb shell input keyevent 224; adb shell wm dismiss-keyguard; sleep 3
mark flick
for i in $(seq 8); do adb shell input keyevent 223; adb shell input keyevent 224; adb shell wm dismiss-keyguard; done
sleep 4
adb shell am start -n "$pkg/.MainActivity" > /dev/null; sleep 3
is "6. locked and unlocked quickly, on the screen there is no service" '! up'
is "6. and the app is the same one, never crashed" '[ "$(pid)" = "$first" ] && ! adb logcat -b crash -d | grep -q "$pkg"'
adb shell input keyevent 223; sleep 4
is "6. and the next lock has its service" 'up'
adb shell input keyevent 224; adb shell wm dismiss-keyguard; sleep 3

mark off; ask stay-off
adb shell input keyevent 223; sleep 5
is "7. switched off, locked: no service" '! up'
mark gone; sleep 12
n=$(ticks gone)
is "7. and the timers stop, so 2 was the service's doing ($n in 12 s)" '[ "$n" -le 1 ]'

is "no crash in the whole run" '! adb logcat -b crash -d | grep -q "$pkg"'
exit $bad
