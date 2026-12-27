import re
import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
PASSWORD_IN_URL = re.compile(r"\w+://[^\s:/@\"'<>]+:([^\s@/\"'<>]+)@")
# Values that are safe to publish because no real system uses them.
PLACEHOLDERS = {"password"}


def find_passwords(text):
    return [p for p in PASSWORD_IN_URL.findall(text) if p not in PLACEHOLDERS]


def tracked_files():
    listed = subprocess.run(
        ["git", "ls-files", "-z"], cwd=REPO, capture_output=True, check=True, text=True
    )
    return [name for name in listed.stdout.split("\0") if name]


def test_scanner_catches_a_password_in_a_url():
    leaked = "# url = postgresql://postgres:" + "hunter2%%21@localhost:5432/flashcards"
    assert find_passwords(leaked) == ["hunter2%%21"]


def test_no_env_file_is_committed():
    assert [f for f in tracked_files() if Path(f).name.startswith(".env")] == []


def test_no_database_password_is_committed():
    # Only name the file: CI logs are public, so never print the password.
    leaking = [
        name
        for name in tracked_files()
        if (REPO / name).is_file()
        and find_passwords((REPO / name).read_text(encoding="utf-8", errors="ignore"))
    ]
    assert leaking == []
