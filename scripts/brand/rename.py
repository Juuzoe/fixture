"""One-off: rename Bostin to Fixture across code, copy and docs. Kept for the record; safe to re-run."""
import os, re, subprocess

ROOT = os.getcwd()
files = subprocess.run(["git", "ls-files"], capture_output=True, text=True, cwd=ROOT).stdout.split()
files = [f for f in files if f != "package-lock.json" and not f.startswith("research/") and f != "scripts/brand/rename.py"]

REPL = [
    ("A bostin clean, every week.", "Your cleaner, every week, same slot."),
    ("bostin_session", "fixture_session"),
    ("__bostinDb", "__fixtureDb"),
    ("bostin.local", "fixture.local"),
    ("bostin.example", "fixture.example"),
    ("bostin-", "fixture-"),
    ("/etc/bostin.env", "/etc/fixture.env"),
    ("/var/lib/bostin/", "/var/lib/fixture/"),
    ('"name": "bostin"', '"name": "fixture"'),
    ("new-app bostin", "new-app fixture"),
    ("app-env bostin", "app-env fixture"),
    ("app-release bostin", "app-release fixture"),
    ("Bostin", "Fixture"),
]
changed = []
for f in files:
    p = os.path.join(ROOT, f)
    if not os.path.isfile(p):
        continue
    try:
        s = open(p, encoding="utf-8").read()
    except UnicodeDecodeError:
        continue
    n = s
    for a, b in REPL:
        n = n.replace(a, b)
    if n != s:
        open(p, "w", encoding="utf-8").write(n)
        changed.append(f)
print("\n".join(changed))
left = subprocess.run(["git", "grep", "-n", "-i", "bostin", "--", ".", ":!package-lock.json", ":!research", ":!scripts/brand/rename.py"], capture_output=True, text=True, cwd=ROOT).stdout
print("--- left ---\n" + left)
