#!/usr/bin/env python3
"""
SET UP THE iOS SIGNING FOR EVERY TARGET, ONCE — answered by a script, not a person.

`eas build --non-interactive` will not attach the existing distribution
certificate to a target that has none (the Apple Watch app, added in 1.86.44):
"Credentials are not set up. Run this command again in interactive mode."
This is that interactive run — `eas credentials -p ios` → production → Build
Credentials → All — with each question answered here, and Apple reached through
the App Store Connect API key (EXPO_ASC_API_KEY_PATH / KEY_ID / ISSUER_ID), so
no Apple ID, password or phone code is asked for.

It only ever says yes to REUSING what exists (the certificate the phone app
already signs with, shared with Rig Remote), to GENERATING a missing
provisioning profile, and to GENERATING a new distribution certificate when
none on file is valid (the shared one runs out 2026-12-22). It never revokes
anything. Any question it does not recognise stops it with the screen printed,
rather than a guess. Run by .github/workflows/ios-credentials.yml.

Each question is answered once: where it sits on the screen is remembered, so
a question eas has not replaced yet (a slow step at Apple) is waited out, never
answered again (a 'y' sent with no question open answers the NEXT one,
unread). This loop is the one in justinnewbold/headrush scripts/ios-credentials.py,
tested there against a stand-in eas built from eas-cli 27.11.0's own prompts.

THE RENEWAL: run Rig Remote's first, then this one. Rig Remote's run makes the
new certificate, and this one then reuses it ("Reuse this distribution
certificate?"). Two runs at once would each make one, and Apple allows three.
"""
import os
import re
import sys
import time

import pexpect

ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]|\x1b[()][0-9A-B]|\r")
child = pexpect.spawn(
    "eas",
    ["credentials", "-p", "ios"],
    cwd=os.path.join(os.path.dirname(__file__), "..", "mobile"),
    encoding="utf-8",
    timeout=180,
    dimensions=(60, 180),
)
seen = ""


def read_for(seconds):
    global seen
    end = time.time() + seconds
    while time.time() < end:
        try:
            seen += child.read_nonblocking(65536, timeout=0.5)
        except pexpect.TIMEOUT:
            pass
        except pexpect.EOF:
            return False
    return True


def screen():
    return ANSI.sub("", seen)


def last_question(text):
    lines = [l for l in text.split("\n") if l.strip().startswith("?")]
    return lines[-1].strip() if lines else ""


def choose(pattern):
    """Move the highlight (❯) to the option matching `pattern`, then Enter."""
    lines = screen().split("\n")
    q = max(i for i, l in enumerate(lines) if l.strip().startswith("?"))
    opts = [l for l in lines[q + 1 :] if l.strip()]
    cur = next((i for i, l in enumerate(opts) if l.lstrip().startswith("❯")), 0)
    want = next((i for i, l in enumerate(opts) if re.search(pattern, l, re.I)), None)
    if want is None:
        die(f"no option matching {pattern!r}")
    key = "\x1b[B" if want > cur else "\x1b[A"
    for _ in range(abs(want - cur)):
        child.send(key)
        time.sleep(0.25)
    child.send("\r")


def die(why):
    print(screen()[-6000:])
    print(f"\nSTOPPED: {why}")
    child.terminate(force=True)
    sys.exit(1)


menu_done = False
answered = set()  # where on the screen each question this script answered starts (the screen only grows at the end)
for step in range(150):
    alive = read_for(3)
    text = screen()
    q = last_question(text)
    tail = text[-2500:]
    if not alive:
        break
    pos = text.rfind(q) if q else -1
    fresh = bool(q) and pos not in answered
    # Back at a NEW menu after "All" ran: the setup is over, whatever it said.
    if menu_done and fresh and "What do you want to do" in q:
        break
    # eas says this, then "Press any key to continue...": the setup is over.
    if menu_done and re.search(r"All credentials are ready to build", text):
        break
    if not q or q.startswith("✔") or not fresh:
        continue  # nothing new yet: an answered question stays the last "?" line until eas asks the next
    print("Q:", q[:150], flush=True)
    if re.search(r"Apple ID:|Password|6 digit|code", q, re.I):
        die("Apple asked for an Apple ID sign-in; the API key was not used")
    elif re.search(r"build profile", q, re.I):
        choose(r"production")
    elif re.search(r"log in to your Apple account", q, re.I):
        child.send("y\r")
    elif re.search(r"What do you want to do", q, re.I):
        if re.search(r"All: Set up all", tail):
            choose(r"All: Set up all")
            menu_done = True
        elif re.search(r"Build Credentials", tail):
            choose(r"Build Credentials")
        else:
            die("an unfamiliar menu")
    elif re.search(r"Reuse this distribution certificate|reuse the original profile", q, re.I):
        child.send("y\r")
    # A profile Apple has retired, or one made with a certificate that has run out: eas prints
    # "? Provisioning Profile - ID: …", then its name and expiry, and asks on a line of its own
    # "Would you like to reuse the original profile?". Yes remakes that same profile with the certificate above.
    elif q.startswith("? Provisioning Profile"):
        if not re.search(r"reuse the original profile\? ›", text[pos:], re.I):
            continue  # its last line is not drawn yet: look again
        child.send("y\r")
    elif re.search(r"Generate a new Apple Provisioning Profile|Generate a new provisioning profile", q, re.I):
        child.send("y\r")
    # No valid distribution certificate on file (the shared one runs out 2026-12-22, and Rig Remote's run has not
    # made the new one yet): eas offers to make one through the API key (eas-cli 27.11.0, promptForCredentials.js).
    elif re.search(r"Generate a new Apple Distribution Certificate", q, re.I):
        child.send("y\r")
    # Apple allows three distribution certificates. If they are all in use, eas asks which to revoke. NEVER revoke
    # from here: they are shared with Rig Remote's builds. A person decides that on developer.apple.com.
    elif re.search(r"certificates to revoke", q, re.I):
        die("Apple has the most distribution certificates it allows, and eas asks which to revoke. Nothing was revoked. "
            "Remove an EXPIRED one on developer.apple.com (Certificates), then run this again.")
    elif re.search(r"Select the iOS Distribution Certificate", q, re.I):
        choose(r"fractal-remote|headrush")
    else:
        die("a question this script does not answer")
    answered.add(pos)
    time.sleep(1)

read_for(5)
out = screen()
print(out[-6000:])
# EAS's own line once every target is signed. The first run's per-target
# block search missed it (the profile was made, the job still went red).
if re.search(r"All credentials are ready to build[^\n]*watchkitapp", out):
    print("\nDONE: the watch app has its signing.")
    sys.exit(0)
print("\nNOT CONFIRMED: read the screen above.")
sys.exit(1)
