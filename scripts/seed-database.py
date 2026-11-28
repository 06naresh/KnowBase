"""Run the idempotent KnowBase lookup-data seed process.

Administrative accounts are deliberately not seeded here; they must be
provisioned through the secure bootstrap process in a later phase.
"""

import sys
from pathlib import Path

API_DIR = Path(__file__).resolve().parents[1] / "apps" / "api"
sys.path.insert(0, str(API_DIR))

from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.db.seed import seed_lookup_data  # noqa: E402


def main() -> None:
    engine = create_engine(get_settings().database_url)
    with Session(engine) as session:
        seed_lookup_data(session)
    engine.dispose()
    print("Seed data is up to date.")


if __name__ == "__main__":
    main()
