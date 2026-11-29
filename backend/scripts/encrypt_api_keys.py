"""Re-encrypt plaintext provider API keys after turning on encryption (issue #7).

Usage (from backend/, with API_KEY_ENCRYPTION_KEY set in the environment):
    python scripts/encrypt_api_keys.py

Reads every api_keys row with its stored value, skips rows already encrypted
(Fernet tokens start with "gAAAAA"), and re-saves the rest through
DatabaseService.update_api_key, which encrypts before writing. Safe to
re-run; already-encrypted rows are untouched. Run once after deploying the
code and setting API_KEY_ENCRYPTION_KEY on the backend host - until then,
decrypt_api_key returns legacy plaintext rows unchanged, so nothing breaks.
"""
import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings
from app.services.db import DatabaseService


async def main() -> None:
    if not os.environ.get("API_KEY_ENCRYPTION_KEY", "").strip():
        print("API_KEY_ENCRYPTION_KEY is not set - nothing to encrypt.")
        return
    db = DatabaseService(get_settings())
    rows = await db.list_api_keys(include_values=True)
    encrypted = skipped = 0
    for row in rows:
        value = str(row.get("key_value") or "")
        if not value or value.startswith("gAAAAA"):
            skipped += 1
            continue
        await db.update_api_key(row["id"], {"key_value": value})
        encrypted += 1
        print(f"encrypted {row.get('service')} key {row['id']}")
    print(f"done: {encrypted} encrypted, {skipped} already encrypted/empty")


if __name__ == "__main__":
    asyncio.run(main())
