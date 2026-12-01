import { getAccessToken } from "@/lib/auth";

export type ChatRole = "user" | "bot";

export type ChatMessage = {
  id?: string;
  user_id: string;
  message: string;
  role: ChatRole;
  timestamp?: string;
  had_answer?: boolean | null;
};

export type DocumentItem = {
  id: string;
  user_id: string;
  file_name: string;
  file_hash?: string;
  status?: "processing" | "ready" | "failed";
  chunk_count: number;
  created_at: string;
};

export type WidgetConfig = {
  widget_id: string;
  user_id: string;
  title: string;
  welcome_message: string;
  suggested_questions: string[];
  allowed_domains?: string[];
  chat_model?: string;
  theme: "dark" | "light";
  accent_color: string;
  secondary_color: string;
  logo_url: string;
  icon_label: string;
  company_name: string;
  company_site: string;
  company_email: string;
  launcher_style: "pill" | "circle";
  launcher_circle_size: number;
  launcher_pill_size: number;
  border_radius: number;
  launcher_label: string;
  input_placeholder: string;
  position: "bottom-right" | "bottom-left";
  bot_goal: string;
  bot_role: string;
  tone: string;
  custom_instructions: string;
  fallback_message: string;
  collect_leads: boolean;
  is_enabled: boolean;
  embed_script?: string;
};

export type WidgetAnalytics = {
  total_messages: number;
  user_messages: number;
  bot_messages: number;
  unique_visitors: number;
  unanswered_count: number;
  total_tokens: number;
  average_latency_ms: number;
  top_questions: Array<{ question: string; count: number }>;
  unanswered_questions: Array<{ question: string; timestamp: string }>;
  daily_messages: Array<{ date: string; count: number }>;
  feedback_helpful?: number;
  feedback_not_helpful?: number;
};

export type WidgetHistory = {
  conversations: Array<{
    visitor_id: string;
    last_seen: string;
    message_count: number;
    last_message: string;
    messages: Array<{ role: "user" | "bot"; message: string; timestamp: string; had_answer?: boolean | null }>;
  }>;
};

export type AdminOverview = {
  users: number;
  admins: number;
  documents: number;
  ready_documents: number;
  processing_documents: number;
  failed_documents: number;
  chunks: number;
  chats: number;
  widgets: number;
  live_widgets: number;
  widget_messages: number;
  api_keys: number;
  enabled_api_keys: number;
};

export type AdminVisitorCountry = {
  country_code: string;
  visitors: number;
  messages: number;
};

export type AdminRecentVisitor = {
  visitor_id: string;
  widget_id: string;
  country_code: string;
  city: string;
  first_seen: string;
  last_seen: string;
  messages: number;
};

export type AdminVisitors = {
  days: number;
  total_visitors: number;
  visitors_today: number;
  visitors_7d: number;
  visitors_30d: number;
  by_country: AdminVisitorCountry[];
  recent_visitors: AdminRecentVisitor[];
};

export type AdminApiKey = {
  id: string;
  service: "groq" | "mistral" | "gemini";
  name: string;
  key_value: string;
  is_enabled: boolean;
  weight: number;
  usage_count: number;
  failure_count: number;
  last_used_at?: string | null;
  last_error: string;
  created_at: string;
};

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  workspace: string;
  provider: string;
  email_verified: boolean;
  is_admin: boolean;
  created_at?: string;
  last_sign_in_at?: string | null;
  source?: string;
};

// Both variable names are accepted: the README used to document NEXT_PUBLIC_API_URL,
// the code used NEXT_PUBLIC_API_BASE_URL. A user who followed the README ended up
// with the localhost fallback in production, so every upload failed with "Failed to fetch".
import { API_BASE_URL } from "@/lib/config";
export { API_BASE_URL };

export async function checkApiHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(`${API_BASE_URL}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return response.ok;
  } catch {
    return false;
  }
}

async function errorMessage(response: Response): Promise<string> {
  const text = await response.text();
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed.detail === "string") return parsed.detail;
  } catch {
    return text || `Request failed with ${response.status}`;
  }
  return text || `Request failed with ${response.status}`;
}

async function jsonRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }

  return response.json() as Promise<T>;
}

export function getHistory(userId: string) {
  return jsonRequest<ChatMessage[]>(`/history?user_id=${encodeURIComponent(userId)}`);
}

export function getDocuments(userId: string) {
  return jsonRequest<DocumentItem[]>(`/documents?user_id=${encodeURIComponent(userId)}`);
}

export function getWidget(userId: string) {
  return jsonRequest<WidgetConfig | null>(`/widgets?user_id=${encodeURIComponent(userId)}`);
}

export function saveWidget(config: Omit<WidgetConfig, "widget_id" | "embed_script">) {
  return jsonRequest<WidgetConfig>("/widgets", {
    method: "POST",
    body: JSON.stringify(config),
  });
}

export async function uploadWidgetLogo(file: File) {
  const token = getAccessToken();
  const body = new FormData();
  body.append("file", file);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/widgets/logo`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body,
    });
  } catch {
    // "Failed to fetch" means the browser could not reach the backend at all:
    // wrong host, backend down, or http backend from an https page. Say which
    // URL was actually tried, or the user cannot tell localhost from production.
    throw new Error(
      `Logo upload could not reach the API at ${API_BASE_URL}. Check that NEXT_PUBLIC_API_BASE_URL points to your real backend (https, not localhost) and redeploy the frontend - NEXT_PUBLIC_ values are baked in at build time, changing the env alone does nothing.`,
    );
  }

  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }

  return response.json() as Promise<{ logo_url: string }>;
}

export function getAnalytics(userId: string) {
  return jsonRequest<WidgetAnalytics>(`/analytics?user_id=${encodeURIComponent(userId)}`);
}

export function getWidgetHistory(userId: string, opts?: { q?: string; visitor_id?: string; limit?: number; offset?: number }) {
  const params = new URLSearchParams({ user_id: userId });
  if (opts?.q) params.set("q", opts.q);
  if (opts?.visitor_id) params.set("visitor_id", opts.visitor_id);
  if (opts?.limit) params.set("limit", String(opts.limit));
  if (opts?.offset) params.set("offset", String(opts.offset));
  return jsonRequest<WidgetHistory>(`/widget-history?${params.toString()}`);
}

export function widgetHistoryExportUrl(userId: string, format: "csv" | "json" = "csv") {
  return `${API_BASE_URL}/widget-history/export?user_id=${encodeURIComponent(userId)}&format=${format}`;
}

export async function uploadPdf(userId: string, file: File) {
  const token = getAccessToken();
  const body = new FormData();
  body.append("user_id", userId);
  body.append("file", file);

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body,
  });

  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }

  return response.json() as Promise<{ document_id: string; file_name: string; chunk_count: number }>;
}

export async function deleteDocument(userId: string, documentId: string) {
  const token = getAccessToken();
  const response = await fetch(
    `${API_BASE_URL}/documents/${documentId}?user_id=${encodeURIComponent(userId)}`,
    { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : undefined },
  );
  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }
}

export async function retryDocumentEmbedding(documentId: string) {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE_URL}/documents/${documentId}/retry-embedding`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }
  return response.json() as Promise<{ document_id: string; file_name: string; chunk_count: number }>;
}

const CHAT_STREAM_TIMEOUT_MS = 135_000;

export async function streamChat(
  userId: string,
  message: string,
  onToken: (token: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, CHAT_STREAM_TIMEOUT_MS);
  const abortFromCaller = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener("abort", abortFromCaller, { once: true });
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  let completed = false;

  try {
    const token = getAccessToken();
    const response = await fetch(`${API_BASE_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ user_id: userId, message, stream: true }),
      signal: controller.signal,
    });

    if (!response.ok) throw new Error(await errorMessage(response));
    if (!response.body) throw new Error("Streaming is not supported in this browser.");

    reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    function dispatchEvent(eventText: string) {
      const lines = eventText.split("\n");
      const eventName = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
      const data = lines
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).replace(/^ /, ""))
        .join("\n");
      if (!data) return;
      if (data === "[DONE]" || eventName === "done") {
        completed = true;
        return;
      }
      if (eventName === "error") {
        let errorMessage = data;
        try {
          const parsed: unknown = JSON.parse(data);
          if (typeof parsed === "string") errorMessage = parsed;
        } catch {
          // Keep the raw event text when it is not JSON.
        }
        throw new Error(errorMessage);
      }
      try {
        const parsed: unknown = JSON.parse(data);
        if (typeof parsed === "string") onToken(parsed);
      } catch {
        onToken(data);
      }
    }

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      const events = buffer.split("\n\n");
      buffer = events.pop() ?? "";

      for (const event of events) {
        dispatchEvent(event);
        if (completed) break;
      }
      if (completed) return;
    }

    buffer += decoder.decode();
    if (buffer.trim()) dispatchEvent(buffer);
    if (!completed) throw new Error("The stream ended before the answer was complete.");
  } catch (error) {
    if (timedOut) throw new Error("The response timed out. Please try again.");
    throw error;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", abortFromCaller);
    if (reader && !completed) void reader.cancel().catch(() => undefined);
  }
}

export function getAdminOverview() {
  return jsonRequest<AdminOverview>("/admin/overview");
}

export function getAdminVisitors(days = 90) {
  return jsonRequest<AdminVisitors>(`/admin/visitors?days=${days}`);
}

export function getAdminUsers() {
  return jsonRequest<AdminUser[]>("/admin/users");
}

export function getAdminApiKeys() {
  return jsonRequest<AdminApiKey[]>("/admin/api-keys");
}

export function createAdminApiKey(payload: {
  service: "groq" | "mistral" | "gemini";
  name: string;
  key_value: string;
  weight: number;
  is_enabled: boolean;
}) {
  return jsonRequest<AdminApiKey>("/admin/api-keys", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminApiKey(id: string, payload: Partial<Pick<AdminApiKey, "name" | "key_value" | "weight" | "is_enabled">>) {
  return jsonRequest<AdminApiKey>(`/admin/api-keys/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminApiKey(id: string) {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE_URL}/admin/api-keys/${id}`, {
    method: "DELETE",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }
}
