"""Commit checks, called by the hooks in .githooks.

staged           refuse local-only paths and private names in staged files
message <file>   refuse AI attribution and private names in the commit message
"""
import re
import subprocess
import sys
from pathlib import Path

LOCAL_ONLY = ("private/", "docs/")
ATTRIBUTION = re.compile(
    r"^\s*co-authored-by:|generated (with|by) .*\b(claude|copilot|codex|chatgpt|cursor|ai)\b"
    r"|noreply@anthropic\.com",
    re.IGNORECASE | re.MULTILINE,
)
NAMES_FILE = Path("private/blocked-names.txt")


def blocked_names():
    """The list is private itself, so a fresh clone does not have it."""
    if not NAMES_FILE.exists():
        return []
    lines = NAMES_FILE.read_text(encoding="utf-8").splitlines()
    return [line.strip().lower() for line in lines if line.strip() and not line.startswith("#")]


def git(*args):
    return subprocess.run(["git", *args], check=True, stdout=subprocess.PIPE).stdout


def contains_name(text):
    return any(name in text.lower() for name in blocked_names())


def check_staged():
    problems = []
    names = git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z").decode("utf-8")
    for path in filter(None, names.split("\0")):
        if path.startswith(LOCAL_ONLY):
            problems.append(f"{path}: this folder stays on your computer")
            continue
        content = git("show", f":{path}").decode("utf-8", errors="ignore")
        if contains_name(path) or contains_name(content):
            problems.append(f"{path}: contains a name from {NAMES_FILE}")
    return problems


def check_message(file):
    text = Path(file).read_text(encoding="utf-8")
    problems = []
    if ATTRIBUTION.search(text):
        problems.append("commit message: remove the co-author or AI attribution line")
    if contains_name(text):
        problems.append(f"commit message: contains a name from {NAMES_FILE}")
    return problems


if __name__ == "__main__":
    found = check_staged() if sys.argv[1] == "staged" else check_message(sys.argv[2])
    for problem in found:
        print(f"Commit refused. {problem}", file=sys.stderr)
    sys.exit(1 if found else 0)
