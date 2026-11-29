"""Encrypt provider API keys at rest (issue #7).

api_keys.key_value used to be stored as plaintext in Supabase, so anyone
with read access to the table (or a database backup) had every Groq/Gemini
key. Values are now encrypted with Fernet (AES-128-CBC + HMAC) using a
server-side key from API_KEY_ENCRYPTION_KEY before they are written, and
decrypted only in memory when a key is chosen for a provider call.

- No key configured: encryption is a no-op, so existing deployments keep
  working. Set API_KEY_ENCRYPTION_KEY (a Fernet key, e.g. from
  `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`)
  on the backend host to turn it on, then run backend/scripts/encrypt_api_keys.py
  once to re-encrypt the rows that were saved as plaintext.
- Legacy plaintext rows keep working: decrypt returns them unchanged when
  they are not a Fernet token (they start with "gAAAAA"), so the migration
  can run after the code deploys without breaking live keys.
- The Fernet key itself must never be committed or stored in Supabase; if
  it is lost, encrypted keys cannot be recovered and must be re-entered.
"""
import os

from cryptography.fernet import Fernet, InvalidToken

_CIPHER: Fernet | None = None
_CIPHER_LOADED = False


def _get_cipher() -> Fernet | None:
    global _CIPHER, _CIPHER_LOADED
    if not _CIPHER_LOADED:
        _CIPHER_LOADED = True
        raw = os.environ.get("API_KEY_ENCRYPTION_KEY", "").strip()
        if raw:
            _CIPHER = Fernet(raw.encode())
    return _CIPHER


def reset_cipher_cache() -> None:
    """Tests only: forget the cached cipher so a new env value is picked up."""
    global _CIPHER, _CIPHER_LOADED
    _CIPHER = None
    _CIPHER_LOADED = False


def encrypt_api_key(plaintext: str) -> str:
    cipher = _get_cipher()
    if not plaintext or cipher is None:
        return plaintext
    return cipher.encrypt(plaintext.encode()).decode()


def decrypt_api_key(stored: str) -> str:
    cipher = _get_cipher()
    if not stored or cipher is None:
        return stored
    if not stored.startswith("gAAAAA"):
        return stored  # Legacy plaintext row, not yet migrated.
    try:
        return cipher.decrypt(stored.encode()).decode()
    except InvalidToken:
        return stored
