from datetime import datetime, timedelta, timezone
import logging
import random
import secrets
from uuid import uuid4

import httpx

from app.core.config import Settings
from app.services.errors import ExternalServiceError
from app.services.key_crypto import decrypt_api_key, encrypt_api_key

logger = logging.getLogger("ragora")


def _vector_literal(values: list[float]) -> str:
    return "[" + ",".join(str(value) for value in values) + "]"


class DatabaseService:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._client = httpx.AsyncClient(
            base_url=f"{settings.supabase_url.rstrip('/')}/rest/v1",
            headers={
                "apikey": settings.supabase_service_role_key,
                "Authorization": f"Bearer {settings.supabase_service_role_key}",
                "Content-Type": "application/json",
                "Prefer": "return=representation",
            },
            timeout=60,
            # Ignore proxy env vars: a malformed NO_PROXY entry (e.g. a
            # bracketed IPv6 address) makes httpx fail at client creation.
            trust_env=False,
        )
        self._storage_client = httpx.AsyncClient(
            base_url=settings.supabase_url.rstrip("/"),
            headers={
                "apikey": settings.supabase_service_role_key,
                "Authorization": f"Bearer {settings.supabase_service_role_key}",
            },
            timeout=60,
            trust_env=False,
        )
        self._asset_bucket_ready = False
        self._api_key_cache: dict[str, tuple[float, list[dict]]] = {}
        self._api_key_inflight: dict[str, int] = {}
        self._api_key_local_usage: dict[str, int] = {}
        self._api_key_local_failures: dict[str, int] = {}

    async def close(self) -> None:
        await self._client.aclose()
        await self._storage_client.aclose()

    async def create_document(self, user_id: str, file_name: str, file_hash: str = "", status: str = "processing", extracted_text: str = "", extracted_pages: int = 0, total_pages: int = 0) -> str:
        document_id = str(uuid4())
        payload = {
            "id": document_id,
            "user_id": user_id,
            "file_name": file_name,
            "file_hash": file_hash,
            "chunk_count": 0,
            "status": status,
            # Issue #9: stored so a stuck upload can be re-embedded
            # without the original file.
            "extracted_text": extracted_text,
            # Issue #21: extraction coverage, so scanned PDFs are flagged.
            "extracted_pages": extracted_pages,
            "total_pages": total_pages,
        }
        try:
            await self._request("POST", "documents", json=payload)
        except ExternalServiceError as exc:
            # A migration adding one of the newer columns has not run
            # yet: retry without the missing columns so uploads keep
            # working, and log the gap.
            detail = exc.detail or ""
            missing = [col for col in ("extracted_text", "extracted_pages", "total_pages") if col in detail]
            if not missing:
                raise
            # The two coverage columns ship in one migration: if either
            # is missing, both are.
            if "extracted_pages" in missing or "total_pages" in missing:
                missing = list(dict.fromkeys(missing + ["extracted_pages", "total_pages"]))
            logger.warning("documents columns missing (%s) - run the pending document migrations; upload continues without them", ", ".join(missing))
            for col in missing:
                payload.pop(col, None)
            await self._request("POST", "documents", json=payload)
        return document_id

    async def get_document(self, user_id: str, document_id: str) -> dict | None:
        response = await self._request(
            "GET",
            "documents",
            params={"select": "*", "user_id": f"eq.{user_id}", "id": f"eq.{document_id}", "limit": "1"},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def update_document_extracted_text(self, document_id: str, extracted_text: str) -> None:
        try:
            await self._request(
                "PATCH",
                "documents",
                params={"id": f"eq.{document_id}"},
                json={"extracted_text": extracted_text},
            )
        except ExternalServiceError as exc:
            if "extracted_text" not in (exc.detail or ""):
                raise
            logger.warning("documents.extracted_text column missing - run supabase/document_extracted_text_migration.sql; re-upload continues without retry support")

    async def update_document_coverage(self, document_id: str, extracted_pages: int, total_pages: int) -> None:
        # Issue #21: extraction coverage for a re-uploaded document.
        # Coverage is informational - a missing column must never break
        # the upload, so the error is logged and swallowed.
        try:
            await self._request(
                "PATCH",
                "documents",
                params={"id": f"eq.{document_id}"},
                json={"extracted_pages": extracted_pages, "total_pages": total_pages},
            )
        except ExternalServiceError as exc:
            if "extracted_pages" not in (exc.detail or "") and "total_pages" not in (exc.detail or ""):
                raise
            logger.warning("documents coverage columns missing - run supabase/document_extraction_coverage_migration.sql; re-upload continues without coverage")

    async def get_user_by_email(self, email: str) -> dict | None:
        response = await self._request(
            "GET",
            "users",
            params={"select": "*", "email": f"eq.{email.lower()}", "limit": "1"},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def get_user_by_workspace(self, workspace: str) -> dict | None:
        response = await self._request(
            "GET",
            "users",
            params={"select": "*", "workspace": f"eq.{workspace}", "limit": "1"},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def get_user_by_id(self, user_id: str) -> dict | None:
        response = await self._request(
            "GET",
            "users",
            params={"select": "*", "id": f"eq.{user_id}", "limit": "1"},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def create_user(
        self,
        email: str,
        name: str,
        workspace: str,
        provider: str,
        password_hash: str | None = None,
        avatar_url: str = "",
        email_verified: bool = False,
        google_sub: str = "",
        is_admin: bool = False,
    ) -> dict:
        response = await self._request(
            "POST",
            "users",
            json={
                "email": email.lower(),
                "name": name,
                "workspace": workspace,
                "provider": provider,
                "password_hash": password_hash,
                "avatar_url": avatar_url,
                "email_verified": email_verified,
                "google_sub": google_sub,
                "is_admin": is_admin,
            },
        )
        return response.json()[0]

    async def update_user(self, user_id: str, payload: dict) -> dict:
        response = await self._request("PATCH", "users", params={"id": f"eq.{user_id}"}, json=payload)
        return response.json()[0]

    async def ensure_admin_user(self, email: str, name: str, workspace: str, password_hash: str) -> dict:
        existing = await self.get_user_by_email(email)
        payload = {
            "name": name,
            "provider": "email",
            "password_hash": password_hash,
            "email_verified": True,
            "is_admin": True,
        }
        if existing:
            return await self.update_user(existing["id"], payload)

        return await self.create_user(
            email=email,
            name=name,
            workspace=workspace,
            provider="email",
            password_hash=password_hash,
            email_verified=True,
            is_admin=True,
        )

    async def list_users(self, limit: int = 100) -> list[dict]:
        response = await self._request(
            "GET",
            "users",
            params={"select": "id,email,name,workspace,provider,email_verified,is_admin,created_at", "order": "created_at.desc", "limit": str(limit)},
        )
        return response.json()

    async def list_auth_users(self, page: int = 1, per_page: int = 200) -> list[dict]:
        response = await self._storage_client.get(
            "/auth/v1/admin/users",
            params={"page": str(page), "per_page": str(per_page)},
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise ExternalServiceError(
                service="Supabase Auth",
                status_code=exc.response.status_code,
                detail=exc.response.text,
            ) from exc
        return response.json().get("users", [])

    async def create_refresh_session(
        self,
        user_id: str,
        token_hash: str,
        expires_at: datetime,
        user_agent: str = "",
    ) -> None:
        await self._request(
            "POST",
            "refresh_sessions",
            json={
                "user_id": user_id,
                "token_hash": token_hash,
                "expires_at": expires_at.isoformat(),
                "user_agent": user_agent[:300],
            },
        )

    async def get_refresh_session(self, token_hash: str) -> dict | None:
        response = await self._request(
            "GET",
            "refresh_sessions",
            params={"select": "*", "token_hash": f"eq.{token_hash}", "revoked_at": "is.null", "expires_at": f"gt.{datetime.utcnow().isoformat()}", "limit": "1"},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def revoke_all_refresh_sessions(self, user_id: str) -> None:
        await self._request(
            "DELETE",
            "refresh_sessions",
            params={"user_id": f"eq.{user_id}"},
        )

    async def revoke_refresh_session(self, token_hash: str) -> None:
        await self._request(
            "PATCH",
            "refresh_sessions",
            params={"token_hash": f"eq.{token_hash}", "revoked_at": "is.null"},
            json={"revoked_at": datetime.utcnow().isoformat()},
        )

    async def create_email_verification(self, user_id: str, code_hash: str, expires_at: datetime) -> None:
        await self._request(
            "POST",
            "email_verifications",
            json={
                "user_id": user_id,
                "code_hash": code_hash,
                "expires_at": expires_at.isoformat(),
            },
        )

    async def get_active_email_verification(self, user_id: str) -> dict | None:
        response = await self._request(
            "GET",
            "email_verifications",
            params={
                "select": "*",
                "user_id": f"eq.{user_id}",
                "used_at": "is.null",
                "expires_at": f"gt.{datetime.utcnow().isoformat()}",
                "order": "created_at.desc",
                "limit": "1",
            },
        )
        rows = response.json()
        return rows[0] if rows else None

    async def mark_email_verification_used(self, verification_id: str) -> None:
        await self._request(
            "PATCH",
            "email_verifications",
            params={"id": f"eq.{verification_id}"},
            json={"used_at": datetime.utcnow().isoformat()},
        )

    async def update_document_chunk_count(self, document_id: str, chunk_count: int, status: str = "ready") -> None:
        await self._request(
            "PATCH",
            "documents",
            params={"id": f"eq.{document_id}"},
            json={"chunk_count": chunk_count, "status": status},
        )

    async def update_document_status(self, document_id: str, status: str, last_error: str | None = None) -> None:
        # Issue #18: the failure reason is stored with the document so the
        # dashboard can show it. A document going back to "processing"
        # (retry / re-upload) clears the stale reason.
        payload: dict[str, str] = {"status": status}
        if last_error is not None:
            payload["last_error"] = last_error[:500]
        elif status == "processing":
            payload["last_error"] = ""
        try:
            await self._request("PATCH", "documents", params={"id": f"eq.{document_id}"}, json=payload)
        except ExternalServiceError as exc:
            # The migration adding last_error has not run yet: retry with
            # the status only so the document never gets stuck.
            if "last_error" not in (exc.detail or ""):
                raise
            logger.warning("documents.last_error column missing - run supabase/document_last_error_migration.sql; status updated without a reason")
            payload.pop("last_error", None)
            await self._request("PATCH", "documents", params={"id": f"eq.{document_id}"}, json=payload)

    async def delete_document_chunks(self, document_id: str) -> None:
        # Used when re-uploading a failed / processing document: the old
        # chunks (if any) must go before the new embedding run inserts fresh ones.
        await self._request("DELETE", "document_chunks", params={"document_id": f"eq.{document_id}"})

    async def get_document_by_hash(self, user_id: str, file_hash: str) -> dict | None:
        if not file_hash:
            return None
        response = await self._request(
            "GET",
            "documents",
            params={"select": "*", "user_id": f"eq.{user_id}", "file_hash": f"eq.{file_hash}", "limit": "1"},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def insert_chunks(
        self,
        user_id: str,
        document_id: str,
        chunks: list[str],
        embeddings: list[list[float]],
    ) -> None:
        rows = [
            {
                "user_id": user_id,
                "document_id": document_id,
                "chunk_text": chunk,
                "embedding": _vector_literal(embedding),
            }
            for chunk, embedding in zip(chunks, embeddings, strict=True)
        ]
        if rows:
            await self._request("POST", "document_chunks", json=rows)

    async def match_chunks(self, user_id: str, embedding: list[float], top_k: int = 5) -> list[dict]:
        response = await self._request(
            "POST",
            "rpc/match_document_chunks",
            json={"query_embedding": _vector_literal(embedding), "match_user_id": user_id, "match_count": top_k},
        )
        return response.json()

    async def list_backup_chunks(self, limit: int = 1000, offset: int = 0) -> list[dict]:
        # Rows saved by supabase/gemini_embedding_migration.sql before the
        # old 1024-dim chunks were deleted. Used only by the re-embed script.
        response = await self._request(
            "GET",
            "document_chunks_mistral_backup",
            params={
                "select": "id,document_id,user_id,chunk_text",
                "order": "document_id,id",
                "limit": str(limit),
                "offset": str(offset),
            },
        )
        return response.json()

    async def insert_chat(self, user_id: str, message: str, role: str) -> None:
        await self._request("POST", "chats", json={"user_id": user_id, "message": message, "role": role})

    async def insert_widget_chat(
        self,
        widget_id: str,
        owner_user_id: str,
        visitor_id: str,
        message: str,
        role: str,
        token_count: int = 0,
        latency_ms: int | None = None,
        had_answer: bool | None = None,
        country_code: str | None = None,
        city: str | None = None,
    ) -> None:
        await self._request(
            "POST",
            "widget_chats",
            json={
                "widget_id": widget_id,
                "owner_user_id": owner_user_id,
                "visitor_id": visitor_id,
                "message": message,
                "role": role,
                "token_count": token_count,
                "latency_ms": latency_ms,
                "had_answer": had_answer,
                "country_code": country_code,
                "city": city,
            },
        )

    async def get_history(self, user_id: str, limit: int = 100) -> list[dict]:
        # Issue #24: bounded - a workspace with 1,000+ messages used to
        # return every row on each /history call.
        response = await self._request(
            "GET",
            "chats",
            params={"select": "*", "user_id": f"eq.{user_id}", "order": "timestamp.asc", "limit": str(limit)},
        )
        return response.json()

    async def get_recent_history(self, user_id: str, limit: int = 12) -> list[dict]:
        response = await self._request(
            "GET",
            "chats",
            params={"select": "*", "user_id": f"eq.{user_id}", "order": "timestamp.desc", "limit": str(limit)},
        )
        return list(reversed(response.json()))

    async def get_documents(self, user_id: str, limit: int | None = None, offset: int = 0) -> list[dict]:
        # Issue #24: limit/offset are pushed to the query when given.
        # limit=None keeps the old behaviour (all rows) for internal
        # callers that need the full document list - chat context and
        # get_document_map - while the /documents route passes its own
        # limit/offset instead of slicing in Python.
        params: dict[str, str] = {"select": "*", "user_id": f"eq.{user_id}", "order": "created_at.desc"}
        if limit is not None:
            params["limit"] = str(limit)
            params["offset"] = str(offset)
        response = await self._request("GET", "documents", params=params)
        return response.json()

    async def get_document_map(self, user_id: str) -> dict[str, dict]:
        documents = await self.get_documents(user_id)
        return {document["id"]: document for document in documents}

    async def upsert_widget(self, config: dict) -> dict:
        existing = await self.get_widget_for_user(config["user_id"])
        payload = {
            "title": config["title"],
            "welcome_message": config["welcome_message"],
            "suggested_questions": config.get("suggested_questions") or [],
            "allowed_domains": config.get("allowed_domains") or [],
            "theme": config["theme"],
            "accent_color": config["accent_color"],
            "secondary_color": config["secondary_color"],
            "logo_url": config["logo_url"],
            "icon_label": config["icon_label"],
            "company_name": config.get("company_name", ""),
            "company_site": config.get("company_site", ""),
            "company_email": config.get("company_email", ""),
            "launcher_style": config["launcher_style"],
            "launcher_circle_size": config.get("launcher_circle_size", 60),
            "launcher_pill_size": config.get("launcher_pill_size", 56),
            "border_radius": config["border_radius"],
            "launcher_label": config["launcher_label"],
            "input_placeholder": config["input_placeholder"],
            "position": config["position"],
            "bot_goal": config["bot_goal"],
            "bot_role": config["bot_role"],
            "tone": config["tone"],
            "custom_instructions": config["custom_instructions"],
            "fallback_message": config["fallback_message"],
            "collect_leads": config["collect_leads"],
            "chat_model": config.get("chat_model") or "",
            "is_enabled": config["is_enabled"],
        }

        async def write_widget(widget_payload: dict) -> dict:
            if existing:
                response = await self._request(
                    "PATCH",
                    "chat_widgets",
                    params={"widget_id": f"eq.{existing['widget_id']}"},
                    json=widget_payload,
                )
                return response.json()[0]

            widget_id = f"w_{secrets.token_urlsafe(18).replace('-', '').replace('_', '')[:20]}"
            response = await self._request(
                "POST",
                "chat_widgets",
                json={"widget_id": widget_id, "user_id": config["user_id"], **widget_payload},
            )
            return response.json()[0]

        try:
            return await write_widget(payload)
        except ExternalServiceError as exc:
            # Backwards compatibility: if Supabase has not run the migration
            # for a newer column yet, PostgREST names that column in the
            # error. Retry without only the named columns, so saving an
            # older widget never breaks outright.
            detail = exc.detail or ""
            strip_keys = {
                key
                for key in {"launcher_circle_size", "launcher_pill_size", "suggested_questions", "allowed_domains", "chat_model"}
                if key in detail
            }
            if not strip_keys:
                raise
            legacy_payload = {
                key: value for key, value in payload.items() if key not in strip_keys
            }
            return await write_widget(legacy_payload)

    async def ensure_widget_asset_bucket(self) -> None:
        if self._asset_bucket_ready:
            return

        bucket = self._settings.widget_asset_bucket
        response = await self._storage_client.post(
            "/storage/v1/bucket",
            json={
                "id": bucket,
                "name": bucket,
                "public": True,
                "file_size_limit": 1_000_000,
                "allowed_mime_types": ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"],
            },
        )
        duplicate_bucket = (
            response.status_code == 409
            or '"statusCode":"409"' in response.text
            or "already exists" in response.text.lower()
            or '"Duplicate"' in response.text
        )
        if response.status_code not in {200, 201} and not duplicate_bucket:
            try:
                response.raise_for_status()
            except httpx.HTTPStatusError as exc:
                raise ExternalServiceError(
                    service="Supabase Storage",
                    status_code=exc.response.status_code,
                    detail=exc.response.text,
                ) from exc
        self._asset_bucket_ready = True

    async def upload_widget_logo(self, user_id: str, content: bytes, content_type: str, extension: str) -> str:
        await self.ensure_widget_asset_bucket()
        bucket = self._settings.widget_asset_bucket
        path = f"logos/{user_id}/{uuid4().hex}.{extension}"
        response = await self._storage_client.post(
            f"/storage/v1/object/{bucket}/{path}",
            headers={
                "Content-Type": content_type,
                "Cache-Control": "31536000",
                "x-upsert": "true",
            },
            content=content,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise ExternalServiceError(
                service="Supabase Storage",
                status_code=exc.response.status_code,
                detail=exc.response.text,
            ) from exc
        return f"{self._settings.supabase_url.rstrip('/')}/storage/v1/object/public/{bucket}/{path}"

    async def get_widget_for_user(self, user_id: str) -> dict | None:
        response = await self._request(
            "GET",
            "chat_widgets",
            params={"select": "*", "user_id": f"eq.{user_id}", "order": "created_at.desc", "limit": "1"},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def get_widget_chats(self, user_id: str, limit: int = 500, since: str | None = None) -> list[dict]:
        # Issue #24: `since` pushes a date filter into the query - the
        # analytics route used to fetch up to 500 rows and filter by
        # days in Python.
        params: dict[str, str] = {
            "select": "*",
            "owner_user_id": f"eq.{user_id}",
            "order": "timestamp.desc",
            "limit": str(limit),
        }
        if since:
            params["timestamp"] = f"gte.{since}"
        response = await self._request("GET", "widget_chats", params=params)
        return response.json()

    async def get_widget(self, widget_id: str) -> dict | None:
        # Enabled-only lookup, kept for callers that must not see disabled widgets.
        widget = await self.get_widget_any(widget_id)
        if widget and not widget.get("is_enabled", True):
            return None
        return widget

    async def get_widget_any(self, widget_id: str) -> dict | None:
        # Public config and chat must see disabled widgets to enforce the
        # flag explicitly. Previously get_widget filtered them out, so the
        # is_enabled check in routes could never run and disabled widgets
        # fell back to default config on the host site.
        response = await self._request(
            "GET",
            "chat_widgets",
            params={"select": "*", "widget_id": f"eq.{widget_id}", "limit": "1"},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def get_widget_chats_for_visitor(self, widget_id: str, visitor_id: str, limit: int = 20) -> list[dict]:
        response = await self._request(
            "GET",
            "widget_chats",
            params={
                "select": "message,role,timestamp",
                "widget_id": f"eq.{widget_id}",
                "visitor_id": f"eq.{visitor_id}",
                "order": "timestamp.desc",
                "limit": str(limit),
            },
        )
        return response.json()

    async def insert_widget_feedback(self, widget_id: str, owner_user_id: str, visitor_id: str, rating: str, bot_message: str = "", question: str = "") -> None:
        await self._request(
            "POST",
            "widget_feedback",
            json={
                "widget_id": widget_id,
                "owner_user_id": owner_user_id,
                "visitor_id": visitor_id,
                "rating": rating,
                "bot_message": bot_message[:2000],
                "question": question[:2000],
            },
        )

    async def get_widget_feedback(self, owner_user_id: str, limit: int = 100) -> list[dict]:
        # Recent feedback rows for the owner, newest first. Counts only
        # existed before; the Reviews page lists the real rows.
        response = await self._request(
            "GET",
            "widget_feedback",
            params={
                "select": "id,widget_id,rating,question,bot_message,created_at",
                "owner_user_id": f"eq.{owner_user_id}",
                "order": "created_at.desc",
                "limit": str(limit),
            },
        )
        return response.json()

    async def get_widget_feedback_counts(self, owner_user_id: str, widget_id: str | None = None) -> dict:
        # Issue #24: two count=exact queries instead of fetching every
        # rating row and counting in Python.
        base: dict[str, str] = {"owner_user_id": f"eq.{owner_user_id}"}
        if widget_id:
            base["widget_id"] = f"eq.{widget_id}"
        return {
            "helpful": await self._count("widget_feedback", {**base, "rating": "eq.helpful"}),
            "not_helpful": await self._count("widget_feedback", {**base, "rating": "eq.not_helpful"}),
        }

    async def get_widget_analytics_sql(self, owner_user_id: str) -> dict | None:
        response = await self._request(
            "POST",
            "rpc/ragora_widget_analytics",
            json={"owner_user_id": owner_user_id},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def delete_document(self, user_id: str, document_id: str) -> None:
        await self._request(
            "DELETE",
            "document_chunks",
            params={"user_id": f"eq.{user_id}", "document_id": f"eq.{document_id}"},
        )
        await self._request(
            "DELETE",
            "documents",
            params={"user_id": f"eq.{user_id}", "id": f"eq.{document_id}"},
        )

    async def delete_user(self, workspace: str) -> None:
        """Delete a workspace and everything it owns, in dependency order.

        Issue #25: `user_id` on documents/chats/widgets is the workspace
        string, not users.id, so no FK can enforce that ownership - the
        full uuid migration (option (a) in the issue) is a breaking
        backfill and is out of scope here. What this method enforces:
        after it runs, zero rows remain for the workspace in every
        workspace-owned table. Children are deleted explicitly, so it
        works with or without the widget FK migration; refresh_sessions
        and email_verifications cascade from users(id) automatically
        when the users row goes. api_keys are a shared pool with no user
        column and are deliberately untouched.
        """
        for table, column in [
            ("document_chunks", "user_id"),
            ("widget_feedback", "owner_user_id"),
            ("widget_visits", "owner_user_id"),
            ("widget_chats", "owner_user_id"),
            ("documents", "user_id"),
            ("chats", "user_id"),
            ("chat_widgets", "user_id"),
        ]:
            await self._request("DELETE", table, params={column: f"eq.{workspace}"})
        await self._request("DELETE", "users", params={"workspace": f"eq.{workspace}"})

    async def list_api_keys(self, service: str | None = None, include_values: bool = False) -> list[dict]:
        params = {
            "select": "*",
            "order": "created_at.desc",
        }
        if service:
            params["service"] = f"eq.{service}"
        response = await self._request("GET", "api_keys", params=params)
        rows = response.json()
        if not include_values:
            for row in rows:
                row["key_value"] = _mask_key(row.get("key_value", ""))
        return rows

    async def create_api_key(self, payload: dict) -> dict:
        # Issue #7: encrypt at rest before the value reaches Supabase.
        payload = dict(payload)
        if payload.get("key_value"):
            payload["key_value"] = encrypt_api_key(str(payload["key_value"]))
        response = await self._request("POST", "api_keys", json=payload)
        self._api_key_cache.pop(payload["service"], None)
        row = response.json()[0]
        row["key_value"] = _mask_key(row.get("key_value", ""))
        return row

    async def update_api_key(self, key_id: str, payload: dict) -> dict:
        payload = dict(payload)
        if payload.get("key_value"):
            payload["key_value"] = encrypt_api_key(str(payload["key_value"]))
        existing = await self._request("GET", "api_keys", params={"select": "service", "id": f"eq.{key_id}", "limit": "1"})
        service = existing.json()[0]["service"] if existing.json() else None
        response = await self._request("PATCH", "api_keys", params={"id": f"eq.{key_id}"}, json=payload)
        if service:
            self._api_key_cache.pop(service, None)
        rows = response.json()
        if not rows:
            return {}
        row = rows[0]
        row["key_value"] = _mask_key(row.get("key_value", ""))
        return row

    async def delete_api_key(self, key_id: str) -> None:
        existing = await self._request("GET", "api_keys", params={"select": "service", "id": f"eq.{key_id}", "limit": "1"})
        service = existing.json()[0]["service"] if existing.json() else None
        await self._request("DELETE", "api_keys", params={"id": f"eq.{key_id}"})
        if service:
            self._api_key_cache.pop(service, None)

    async def choose_api_key(self, service: str, cache_seconds: int = 30, exclude_ids: set[str] | None = None) -> dict | None:
        now = datetime.utcnow().timestamp()
        cached_at, cached = self._api_key_cache.get(service, (0, []))
        if not cached or now - cached_at > cache_seconds:
            response = await self._request(
                "GET",
                "api_keys",
                params={
                    "select": "*",
                    "service": f"eq.{service}",
                    "is_enabled": "eq.true",
                    "order": "failure_count.asc,usage_count.asc",
                },
            )
            cached = response.json()
            self._api_key_cache[service] = (now, cached)

        if not cached:
            return None

        excluded = exclude_ids or set()
        candidates = [row for row in cached if row["id"] not in excluded]
        if not candidates:
            return None

        def score(row: dict) -> float:
            key_id = row["id"]
            weight = max(1, int(row.get("weight") or 1))
            usage = int(row.get("usage_count") or 0) + self._api_key_local_usage.get(key_id, 0)
            failures = int(row.get("failure_count") or 0) + self._api_key_local_failures.get(key_id, 0)
            inflight = self._api_key_inflight.get(key_id, 0)
            return ((usage + (inflight * 2)) / weight) + (failures * 8) + random.random()

        chosen = min(candidates, key=score)
        key_id = chosen["id"]
        self._api_key_inflight[key_id] = self._api_key_inflight.get(key_id, 0) + 1
        self._api_key_local_usage[key_id] = self._api_key_local_usage.get(key_id, 0) + 1
        # Issue #7: the cache keeps the ciphertext; only the returned copy
        # is decrypted, in memory, for the provider call.
        chosen = dict(chosen)
        chosen["key_value"] = decrypt_api_key(str(chosen.get("key_value") or ""))
        return chosen

    def _release_api_key(self, key_id: str) -> None:
        current = self._api_key_inflight.get(key_id, 0)
        if current <= 1:
            self._api_key_inflight.pop(key_id, None)
        else:
            self._api_key_inflight[key_id] = current - 1

    async def record_api_key_success(self, key_id: str) -> None:
        self._release_api_key(key_id)
        if key_id in self._api_key_local_failures:
            self._api_key_local_failures[key_id] = max(0, self._api_key_local_failures[key_id] - 1)
        await self._request(
            "POST",
            "rpc/increment_api_key_success",
            json={"key_id": key_id},
        )

    async def record_api_key_failure(self, key_id: str, error: str) -> None:
        self._release_api_key(key_id)
        self._api_key_local_failures[key_id] = self._api_key_local_failures.get(key_id, 0) + 1
        await self._request(
            "POST",
            "rpc/increment_api_key_failure",
            json={"key_id": key_id, "error_message": error[:500]},
        )

    async def admin_overview(self) -> dict:
        users = await self.list_users(limit=500)
        auth_users = await self.list_auth_users(per_page=500)
        docs = (await self._request("GET", "documents", params={"select": "id,status,chunk_count"})).json()
        # Issue #24: chat history counts come from count=exact instead of
        # fetching whole tables and len()ing them in Python, so the
        # overview cost stays flat as history grows. Documents are still
        # fetched - the status breakdown and chunk sum need the rows, and
        # documents do not grow with chat history. Users/auth users are
        # bounded by user count, not history.
        return {
            "users": len(auth_users) or len(users),
            "admins": len([user for user in users if user.get("is_admin")]),
            "documents": len(docs),
            "ready_documents": len([doc for doc in docs if doc.get("status", "ready") == "ready"]),
            "processing_documents": len([doc for doc in docs if doc.get("status") == "processing"]),
            "failed_documents": len([doc for doc in docs if doc.get("status") == "failed"]),
            "chunks": sum(doc.get("chunk_count") or 0 for doc in docs),
            "chats": await self._count("chats"),
            "widgets": await self._count("chat_widgets"),
            "live_widgets": await self._count("chat_widgets", {"is_enabled": "eq.true"}),
            "widget_messages": await self._count("widget_chats"),
            "api_keys": await self._count("api_keys"),
            "enabled_api_keys": await self._count("api_keys", {"is_enabled": "eq.true"}),
        }

    async def admin_visitors(self, days: int = 90) -> dict:
        # Visitor stats from user-role widget chats in the last `days` days.
        # One row per visitor question; a visitor's country/city come from
        # their latest row. Rows recorded before the geo migration, or from
        # non-Vercel traffic, have no country and group under "" (Unknown).
        now = datetime.now(timezone.utc)
        since = (now - timedelta(days=days)).isoformat()
        rows = (await self._request(
            "GET",
            "widget_chats",
            params={
                "select": "visitor_id,widget_id,country_code,city,timestamp",
                "role": "eq.user",
                "timestamp": f"gte.{since}",
                "order": "timestamp.desc",
                "limit": "10000",
            },
        )).json()
        visitors: dict[str, dict] = {}
        for row in rows:
            visitor_id = row.get("visitor_id") or ""
            if not visitor_id:
                continue
            timestamp = row.get("timestamp") or ""
            entry = visitors.get(visitor_id)
            if entry is None:
                visitors[visitor_id] = {
                    "visitor_id": visitor_id,
                    "widget_id": row.get("widget_id") or "",
                    "country_code": (row.get("country_code") or "").upper(),
                    "city": row.get("city") or "",
                    "first_seen": timestamp,
                    "last_seen": timestamp,
                    "messages": 1,
                }
            else:
                entry["messages"] += 1
                if timestamp < entry["first_seen"]:
                    entry["first_seen"] = timestamp
                if timestamp > entry["last_seen"]:
                    entry["last_seen"] = timestamp
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        day7_start = now - timedelta(days=7)
        day30_start = now - timedelta(days=30)

        def _seen_at(value: str) -> datetime | None:
            try:
                return datetime.fromisoformat(value.replace("Z", "+00:00"))
            except (ValueError, AttributeError):
                return None

        def _active_since(entry: dict, start: datetime) -> bool:
            seen = _seen_at(entry["last_seen"])
            return seen is not None and seen >= start

        by_country: dict[str, dict] = {}
        for entry in visitors.values():
            code = entry["country_code"]
            bucket = by_country.setdefault(code, {"country_code": code, "visitors": 0, "messages": 0})
            bucket["visitors"] += 1
            bucket["messages"] += entry["messages"]
        recent = sorted(visitors.values(), key=lambda entry: entry["last_seen"], reverse=True)[:25]
        return {
            "days": days,
            "total_visitors": len(visitors),
            "visitors_today": sum(1 for entry in visitors.values() if _active_since(entry, today_start)),
            "visitors_7d": sum(1 for entry in visitors.values() if _active_since(entry, day7_start)),
            "visitors_30d": sum(1 for entry in visitors.values() if _active_since(entry, day30_start)),
            "by_country": sorted(by_country.values(), key=lambda bucket: bucket["visitors"], reverse=True),
            "recent_visitors": recent,
        }

    async def insert_widget_visit(
        self,
        widget_id: str,
        owner_user_id: str,
        visitor_id: str,
        country_code: str | None = None,
        city: str | None = None,
    ) -> bool:
        # Site-visit telemetry: one row per visitor per day (unique on
        # widget_id, visitor_id, visit_date). A repeat load the same day
        # conflicts with 409: already counted, not an error.
        today = datetime.now(timezone.utc).date().isoformat()
        try:
            await self._request(
                "POST",
                "widget_visits",
                json={
                    "widget_id": widget_id,
                    "owner_user_id": owner_user_id,
                    "visitor_id": visitor_id,
                    "visit_date": today,
                    "country_code": country_code,
                    "city": city,
                },
            )
        except ExternalServiceError as exc:
            if exc.status_code == 409:
                return False
            raise
        return True

    async def admin_site_visitors(self, days: int = 90) -> dict:
        # Site-visit stats from widget_visits: every widget load, not only
        # visitors who messaged. Rows are one per visitor per day, so a
        # row count is a unique-visitor count for that date; lifetime
        # uniques are distinct visitor_ids across the fetched rows.
        # The fetch caps at 10k rows (most recent first); at current
        # volumes that covers everything recorded so far.
        rows = (await self._request(
            "GET",
            "widget_visits",
            params={
                "select": "widget_id,owner_user_id,visitor_id,visit_date,country_code,city,created_at",
                "order": "created_at.desc",
                "limit": "10000",
            },
        )).json()
        now = datetime.now(timezone.utc)
        today = now.date().isoformat()
        day7_start = (now - timedelta(days=7)).date().isoformat()
        day30_start = (now - timedelta(days=30)).date().isoformat()

        def _visit_date(row: dict) -> str:
            return (row.get("visit_date") or "")[:10]

        visitors: set[str] = set()
        visitors_today: set[str] = set()
        visitors_7d: set[str] = set()
        visitors_30d: set[str] = set()
        daily_counts: dict[str, set[str]] = {}
        by_widget_visitors: dict[str, set[str]] = {}
        latest_country: dict[str, str] = {}
        for row in rows:
            visitor_id = row.get("visitor_id") or ""
            if not visitor_id:
                continue
            visit_date = _visit_date(row)
            visitors.add(visitor_id)
            if visit_date == today:
                visitors_today.add(visitor_id)
            if visit_date >= day7_start:
                visitors_7d.add(visitor_id)
            if visit_date >= day30_start:
                visitors_30d.add(visitor_id)
            if visit_date:
                daily_counts.setdefault(visit_date, set()).add(visitor_id)
            widget_id = row.get("widget_id") or ""
            by_widget_visitors.setdefault(widget_id, set()).add(visitor_id)
            # Rows arrive newest first, so the first country seen per
            # visitor is their latest one; each visitor counts once,
            # under that country.
            latest_country.setdefault(visitor_id, (row.get("country_code") or "").upper())

        daily = []
        for offset in range(days - 1, -1, -1):
            date = (now - timedelta(days=offset)).date().isoformat()
            daily.append({"date": date, "visitors": len(daily_counts.get(date, set()))})
        by_country_counts: dict[str, int] = {}
        for code in latest_country.values():
            by_country_counts[code] = by_country_counts.get(code, 0) + 1
        by_country = sorted(
            (
                {"country_code": code, "visitors": count}
                for code, count in by_country_counts.items()
            ),
            key=lambda bucket: bucket["visitors"],
            reverse=True,
        )
        by_widget = sorted(
            (
                {"widget_id": widget_id, "visitors": len(ids)}
                for widget_id, ids in by_widget_visitors.items()
                if widget_id
            ),
            key=lambda bucket: bucket["visitors"],
            reverse=True,
        )[:10]
        recent_visits = [
            {
                "visitor_id": row.get("visitor_id") or "",
                "widget_id": row.get("widget_id") or "",
                "country_code": (row.get("country_code") or "").upper(),
                "city": row.get("city") or "",
                "visit_date": _visit_date(row),
                "created_at": row.get("created_at") or "",
            }
            for row in rows[:25]
            if row.get("visitor_id")
        ]
        return {
            "days": days,
            "total_visitors": len(visitors),
            "visitors_today": len(visitors_today),
            "visitors_7d": len(visitors_7d),
            "visitors_30d": len(visitors_30d),
            "total_visits": len(rows),
            "daily": daily,
            "by_country": by_country,
            "by_widget": by_widget,
            "recent_visits": recent_visits,
        }

    async def _count(self, path: str, params: dict[str, str] | None = None) -> int:
        """Row count via PostgREST count=exact, without fetching rows.

        Issue #24: a `select=id&limit=0` request with
        `Prefer: count=exact` returns the total in the Content-Range
        header and an empty body. If the header is missing (older
        PostgREST / proxy stripping it), fall back to fetching the rows
        and counting them, as before.
        """
        query: dict[str, str] = {"select": "id", "limit": "0"}
        if params:
            query.update(params)
        response = await self._request("GET", path, params=query, headers={"Prefer": "count=exact"})
        total = _parse_content_range_total(response.headers.get("Content-Range", ""))
        if total is not None:
            return total
        logger.warning("count=exact unavailable for %s - falling back to row fetch", path)
        rows = (await self._request("GET", path, params={"select": "id", **(params or {})})).json()
        return len(rows)

    async def _request(self, method: str, path: str, **kwargs) -> httpx.Response:
        response = await self._client.request(method, path, **kwargs)
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise ExternalServiceError(
                service="Supabase",
                status_code=exc.response.status_code,
                detail=exc.response.text,
            ) from exc
        return response


def _parse_content_range_total(value: str) -> int | None:
    """Total row count from a PostgREST Content-Range header ("*/42" or "0-0/42")."""
    try:
        return int(value.rsplit("/", 1)[1])
    except (ValueError, IndexError):
        return None


def _mask_key(value: str) -> str:
    if not value:
        return ""
    if len(value) <= 10:
        return "••••"
    return f"{value[:6]}••••••••{value[-4:]}"
