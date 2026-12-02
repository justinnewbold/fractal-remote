#!/usr/bin/env bash
# React Native's prebuilt iOS parts, fetched before `pod install` asks for
# them, on a GitHub Mac.
#
# pod install downloads React Native's core and its dependencies (each Debug
# and Release) and Hermes's engine (Debug and Release) from Maven Central,
# with one plain curl each: no retry, no resume. On 2 December 2026 Maven
# served some of them to GitHub's Macs at about 18 KB a second, and the
# stream broke part-way twice running ("curl: (92) HTTP/2 stream 1 was not
# closed cleanly"), so the iPhone check went red on a download, not on the
# app.
#
# So this puts those six where React Native's own scripts look first
# (~/Library/Caches/ReactNative: `shared_cache_dir` in
# node_modules/react-native/scripts/cocoapods/utils.rb, and `shared_cache_dir`
# in sdks/hermes-engine/hermes-utils.rb, under the names rncore.rb,
# rndependencies.rb and hermes-utils.rb give them), each checked against the
# SHA-1 Maven publishes beside it. pod install then copies them ("Cache hit")
# and checks them again itself. A try that breaks, crawls or is answered with
# a passing error (429, a 5xx) is picked up where it stopped (curl -C -), as
# many times as the deadline allows; a file Maven says it does not have (404,
# 410) is left to pod install at once.
#
# NOT COVERED HERE: CocoaPods also downloads the Debug core, dependencies and
# Hermes tarballs a second time as those pods' sources, through its own curl.
# .github/actions/rn-prebuilt gives that curl (and every other one pod install
# runs) retries on any error, by a .curlrc written after this script.
#
# It never fails the job: where it cannot finish, it says so and pod install
# tries for itself, as it always did. It writes complete=true to
# $GITHUB_OUTPUT only when every part is in place AND was checked against
# Maven's SHA-1, so an unchecked or partial set is never saved to the Actions
# cache (.github/actions/rn-prebuilt).
#
# bash 3.2 (macOS's own): no associative arrays, no mapfile.
#
# Usage: bash scripts/rn-prebuilt.sh [the app's folder, default mobile]

set -u

MOBILE="${1:-mobile}"
say() { echo "[rn-prebuilt] $*"; }
done_with() {
  [ -n "${GITHUB_OUTPUT:-}" ] && echo "complete=$1" >> "$GITHUB_OUTPUT"
  exit 0
}

VERSION="$(node -p "require('./$MOBILE/node_modules/react-native/package.json').version" 2>/dev/null)"
if ! printf '%s' "$VERSION" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$'; then
  # A nightly or a release candidate is not under these names on Maven.
  say "::warning::React Native's version under $MOBILE/node_modules is not a release (\"$VERSION\"); pod install will download its parts itself."
  done_with false
fi

# Hermes's version is the podspec's: version.properties, the V1 line unless
# RCT_HERMES_V1_ENABLED is 0 (sdks/hermes-engine/hermes-engine.podspec).
PROPS="$MOBILE/node_modules/react-native/sdks/hermes-engine/version.properties"
if [ "${RCT_HERMES_V1_ENABLED:-1}" = 0 ]; then HKEY=HERMES_VERSION_NAME; else HKEY=HERMES_V1_VERSION_NAME; fi
HERMES="$(sed -n "s/^$HKEY=//p" "$PROPS" 2>/dev/null | tr -d '[:space:]')"
if ! printf '%s' "$HERMES" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$'; then
  say "::warning::Hermes's version could not be read from $PROPS; pod install will download Hermes itself."
  HERMES=""
fi

CACHE="$HOME/Library/Caches/ReactNative"
WORK="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/rn-prebuilt"
ROOT="${ENTERPRISE_REPOSITORY:-https://repo1.maven.org/maven2}"
ROOT="${ROOT%/}"
# How long the whole fetch may take. A green iPhone job spends about a
# quarter of an hour after Pods, inside its 90 minutes; turn-check's 60 hold
# it too (about half an hour after Pods).
DEADLINE=$((SECONDS + ${RN_PREBUILT_MINUTES:-25} * 60))
mkdir -p "$CACHE" "$WORK"

PARTS="dependencies-debug dependencies-release core-debug core-release"
[ -n "$HERMES" ] && PARTS="$PARTS hermes-debug hermes-release"
WANTED=0
for part in $PARTS; do WANTED=$((WANTED + 1)); done

# The SHA-1 Maven publishes beside a file, lower case; nothing if it cannot
# be read before the deadline.
want_sha1() {
  local tries=0 got
  while [ $tries -lt 5 ] && [ $SECONDS -lt $DEADLINE ]; do
    got="$(curl -fsSL --connect-timeout 20 --max-time 60 "$1.sha1" 2>/dev/null | tr -d '[:space:]' | tr 'A-F' 'a-f')"
    if printf '%s' "$got" | grep -Eq '^[0-9a-f]{40}$'; then printf '%s' "$got"; return 0; fi
    tries=$((tries + 1))
    sleep 3
  done
  return 1
}
have_sha1() { shasum -a 1 "$1" 2>/dev/null | cut -d' ' -f1; }

ready=0
checked=0
for part in $PARTS; do
  kind="${part%-*}"
  conf="${part##*-}"
  if [ "$kind" = hermes ]; then
    file="hermes-ios-$HERMES-$conf.tar.gz"
    url="$ROOT/com/facebook/hermes/hermes-ios/$HERMES/hermes-ios-$HERMES-hermes-ios-$conf.tar.gz"
    agent="react-native-$HERMES"
  else
    file="reactnative-$kind-$VERSION-$conf.tar.gz"
    url="$ROOT/com/facebook/react/react-native-artifacts/$VERSION/react-native-artifacts-$VERSION-reactnative-$part.tar.gz"
    agent="react-native-$VERSION"
  fi
  want="$(want_sha1 "$url" || true)"

  if [ -s "$CACHE/$file" ]; then
    if [ -n "$want" ] && [ "$(have_sha1 "$CACHE/$file")" = "$want" ]; then
      say "$file: already here, and its SHA-1 is Maven's"
      ready=$((ready + 1)); checked=$((checked + 1))
      continue
    fi
    if [ -z "$want" ]; then
      say "$file: already here; Maven's SHA-1 could not be read, so pod install checks it if Maven answers then"
      ready=$((ready + 1))
      continue
    fi
    say "$file: the copy here is not Maven's; fetching it again"
    rm -f "$CACHE/$file"
  fi

  tmp="$WORK/$file.part"
  rm -f "$tmp"
  try=0
  got=no
  while [ $SECONDS -lt $DEADLINE ]; do
    try=$((try + 1))
    # -C - picks up where the last try stopped. A transfer that crawls under
    # 20 KB a second for half a minute is dropped and picked up again on a
    # fresh connection, which keeps what it had; and no try outlives the
    # deadline (curl's floor is an average over a few seconds, which a
    # bursty crawl can keep above it).
    http="$(curl -fL -A "$agent" --connect-timeout 30 \
      --speed-limit 20480 --speed-time 30 --max-time $((DEADLINE - SECONDS)) \
      -w '%{http_code}' -C - -o "$tmp" "$url")"
    code=$?
    # A part that is whole is taken: on a resume of a whole part, curl
    # takes the server's 416 as done and exits 0 with the file as it was.
    if [ -s "$tmp" ] && { [ $code -eq 0 ] || [ -n "$want" ]; }; then
      if [ -z "$want" ] || [ "$(have_sha1 "$tmp")" = "$want" ]; then
        mv -f "$tmp" "$CACHE/$file"
        got=yes
        break
      fi
    fi
    if [ $code -eq 22 ] && { [ "$http" = 404 ] || [ "$http" = 410 ]; }; then
      say "$file: Maven has no such file ($http); pod install will try for itself"
      break
    fi
    if [ $code -eq 0 ] || [ $code -eq 33 ] || [ $code -eq 36 ]; then
      # Whole but not Maven's (or longer than the file, which curl also
      # ends with 0 on a resume), or a server that will not resume: start
      # that file again from nothing.
      say "$file: try $try ended (curl $code, HTTP $http) with nothing usable; starting it again"
      rm -f "$tmp"
    else
      # A dropped stream, a crawl, the deadline, or an error that passes
      # (429, a 5xx): keep what is here and pick it up.
      say "$file: try $try stopped (curl $code, HTTP $http); picking it up where it stopped"
    fi
    [ $SECONDS -lt $DEADLINE ] || break
    if [ "$http" = 429 ]; then sleep 20
    elif [ $try -lt 5 ]; then sleep 3
    else sleep 10
    fi
  done

  if [ "$got" = yes ]; then
    say "$file: fetched in $try $( [ $try -eq 1 ] && echo try || echo tries ), $( [ -n "$want" ] && echo "and its SHA-1 is Maven's" || echo "but Maven's SHA-1 could not be read, so it is not saved to the cache" )"
    ready=$((ready + 1))
    [ -n "$want" ] && checked=$((checked + 1))
  else
    rm -f "$tmp"
    say "::warning::$file could not be fetched ($try $( [ $try -eq 1 ] && echo try || echo tries )); pod install will try for itself."
  fi
done

if [ $ready -eq $WANTED ] && [ $checked -eq $WANTED ] && [ -n "$HERMES" ]; then
  say "all $WANTED of React Native $VERSION's and Hermes $HERMES's parts are in $CACHE, each checked against Maven's SHA-1"
  done_with true
fi
say "$ready of $WANTED parts are in $CACHE, $checked of them checked against Maven's SHA-1; nothing is saved to the cache"
done_with false
