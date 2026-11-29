from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    supabase_url: str
    supabase_service_role_key: str
    mistral_api_key: str = ""  # Legacy, no longer used for embeddings (Gemini now). Kept so old .env files still load.
    gemini_api_key: str = ""  # Free tier, no card needed. Get one at Google AI Studio, set GEMINI_API_KEY on the backend host.
    embedding_model: str = "gemini-embedding-001"
    groq_api_key: str
    groq_model: str = "openai/gpt-oss-20b"
    groq_fallback_model: str = "openai/gpt-oss-120b"
    frontend_origin: str = "http://localhost:3000"
    allowed_origins: str = "*"
    chunk_size: int = 1100
    chunk_overlap: int = 160
    embedding_dimension: int = 768  # gemini-embedding-001 truncated to 768-dim via outputDimensionality, not Mistral's 1024.
    retrieval_match_count: int = 12
    retrieval_context_count: int = 6
    retrieval_min_similarity: float = 0.22
    jwt_secret: str  # Required. No default on purpose: a default JWT secret lets anyone forge tokens.
    access_token_minutes: int = 45
    refresh_token_days: int = 30
    google_client_id: str = ""
    admin_emails: str = ""
    bootstrap_admin_email: str = ""  # Only bootstrapped when both email and password are set.
    bootstrap_admin_password: str = ""  # Required with bootstrap_admin_email. No default on purpose.
    key_rotation_cache_seconds: int = 30
    api_key_encryption_key: str = ""  # Issue #7: Fernet key encrypting api_keys.key_value at rest. Generate with Fernet.generate_key(); if empty, keys are stored as before (plaintext) - set it, then run backend/scripts/encrypt_api_keys.py once.
    # Issue #10: retry loops had no total deadline - a forced 429 could hang
    # a request until the platform killed it. Budgets bound the whole retry
    # loop, not one attempt.
    llm_total_timeout_seconds: int = 60
    llm_stream_timeout_seconds: int = 120
    llm_first_token_timeout_seconds: int = 30
    embedding_batch_timeout_seconds: int = 55
    widget_asset_bucket: str = "ragora-widget-assets"
    email_verification_minutes: int = 10
    password_reset_minutes: int = 60
    max_pdf_bytes: int = 20_000_000
    max_pdf_pages: int = 200
    max_widget_message_chars: int = 2000
    max_chat_message_chars: int = 4000
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    smtp_from_name: str = "Ragora"
    smtp_use_tls: bool = True

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


@lru_cache
def get_settings() -> Settings:
    return Settings()
