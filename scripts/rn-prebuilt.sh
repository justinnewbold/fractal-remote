#!/usr/bin/env bash
# React Native's prebuilt iOS parts, fetched before `pod install` asks for
# them, on a GitHub Mac.
#
# `pod install` downloads four tarballs from Maven Central (React Native's
# core and its dependencies, each Debug and Release) with one plain curl
# each: no retry, no resume. On 2 December 2026 Maven served some of them to
# GitHub's Macs at about 18 KB a second, and the stream broke part-way twice
# running ("curl: (92) HTTP/2 stream 1 was not closed cleanly"), so the
# iPhone check went red on a download, not on the app.
#
# So this puts them where React Native's own scripts look first
# (~/Library/Caches/ReactNative, `shared_cache_dir` in
# node_modules/react-native/scripts/cocoapods/utils.rb, under the names
# rncore.rb and rndependencies.rb give them), each checked against the SHA-1
# Maven publishes beside it, and pod install then copies them ("Cache hit")
# and checks them again itself. A download that breaks or crawls is picked up
# where it stopped (curl -C -), as many times as the deadline allows.
#
# It never fails the job: where it cannot finish, it says so and pod install
# tries for itself, as it always did. It writes complete=true to
# $GITHUB_OUTPUT only when all four are in place and checked, so a partial
# set is never saved to the Actions cache (.github/actions/rn-prebuilt).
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
case "$VERSION" in
  [0-9]*.[0-9]*.[0-9]*) ;;
  *) say "::warning::No React Native version found under $MOBILE/node_modules; pod install will download its parts itself."; done_with false ;;
esac

CACHE="$HOME/Library/Caches/ReactNative"
WORK="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/rn-prebuilt"
BASE="${ENTERPRISE_REPOSITORY:-https://repo1.maven.org/maven2}"
BASE="${BASE%/}/com/facebook/react/react-native-artifacts/$VERSION"
# How long the whole fetch may take. A green iPhone job spends about a
# quarter of an hour after Pods, inside its 90 minutes.
DEADLINE=$((SECONDS + ${RN_PREBUILT_MINUTES:-45} * 60))
mkdir -p "$CACHE" "$WORK"

# The SHA-1 Maven publishes beside a file, lower case; nothing if it cannot be read.
want_sha1() {
  local tries=0 got
  while [ $tries -lt 5 ]; do
    got="$(curl -fsSL --connect-timeout 20 --max-time 60 "$1.sha1" 2>/dev/null | tr -d '[:space:]' | tr 'A-F' 'a-f')"
    if printf '%s' "$got" | grep -Eq '^[0-9a-f]{40}$'; then printf '%s' "$got"; return 0; fi
    tries=$((tries + 1))
    sleep 3
  done
  return 1
}
have_sha1() { shasum -a 1 "$1" 2>/dev/null | cut -d' ' -f1; }

ready=0
for part in dependencies-debug dependencies-release core-debug core-release; do
  kind="${part%-*}"
  conf="${part##*-}"
  file="reactnative-$kind-$VERSION-$conf.tar.gz"
  url="$BASE/react-native-artifacts-$VERSION-reactnative-$part.tar.gz"
  want="$(want_sha1 "$url" || true)"

  if [ -s "$CACHE/$file" ]; then
    if [ -n "$want" ] && [ "$(have_sha1 "$CACHE/$file")" = "$want" ]; then
      say "$file: already here, and its SHA-1 is Maven's"
      ready=$((ready + 1))
      continue
    fi
    if [ -z "$want" ]; then
      say "$file: already here; Maven's SHA-1 could not be read, so pod install checks it"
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
    # fresh connection, which keeps what it had.
    curl -fL -A "react-native-$VERSION" --connect-timeout 30 \
      --speed-limit 20480 --speed-time 30 \
      -C - -o "$tmp" "$url"
    code=$?
    if [ -s "$tmp" ] && { [ $code -eq 0 ] || [ -n "$want" ]; }; then
      if [ -z "$want" ] || [ "$(have_sha1 "$tmp")" = "$want" ]; then
        mv -f "$tmp" "$CACHE/$file"
        got=yes
        break
      fi
    fi
    if [ $code -eq 0 ] || [ $code -eq 22 ] || [ $code -eq 33 ] || [ $code -eq 36 ]; then
      # Whole but wrong, an HTTP error, or a server that will not resume
      # (a 416 for a part that is already as long as the file, say): start
      # that file again from nothing.
      say "$file: try $try ended (curl $code) with nothing usable; starting it again"
      rm -f "$tmp"
    else
      say "$file: try $try stopped (curl $code); picking it up where it stopped"
    fi
    if [ $try -lt 5 ]; then sleep 3; else sleep 10; fi
  done

  if [ "$got" = yes ]; then
    say "$file: fetched in $try $( [ $try -eq 1 ] && echo try || echo tries ), and its SHA-1 is $( [ -n "$want" ] && echo "Maven's" || echo "not published, so pod install checks it" )"
    ready=$((ready + 1))
  else
    rm -f "$tmp"
    say "::warning::$file could not be fetched in time ($try tries); pod install will try for itself."
  fi
done

if [ $ready -eq 4 ]; then
  say "all four of React Native $VERSION's parts are in $CACHE"
  done_with true
fi
done_with false
