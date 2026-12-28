import os
import subprocess
import sys


def test_test_suite_ignores_a_database_url_set_in_the_shell():
    production = "postgresql://production.invalid/live"
    code = "import tests.conftest; from app.db.session import engine; print(engine.url)"
    result = subprocess.run(
        [sys.executable, "-c", code],
        env={**os.environ, "DATABASE_URL": production},
        capture_output=True,
        text=True,
        check=True,
    )
    assert result.stdout.strip() == "sqlite://"
