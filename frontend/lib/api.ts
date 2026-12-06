import { clearSession, getAccessToken, refreshSession } from "@/lib/auth";

export type ChatRole = "user" | "bot";

export type ChatMessage = {
  id?: string;
  user_id: string;
  message: string;
  role: ChatRole;
  timestamp?: string;
};

export type DocumentItem = {
  id: string;
  user_id: string;
  file_name: string;
  file_hash?: string;
  status?: "processing" | "ready" | "failed";
  chunk_count: number;
  created_at: string;
  // Issue #18: why the document failed, shown under the status.
  last_error?: string;
  // Issue #21: extraction coverage - pages with text / total pages.
  extracted_pages?: number;
  total_pages?: number;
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

export type AdminSiteVisitorDay = {
  date: string;
  visitors: number;
};

export type AdminSiteVisitorCountry = {
  country_code: string;
  visitors: number;
};

export type AdminSiteVisitorWidget = {
  widget_id: string;
  visitors: number;
};

export type AdminSiteRecentVisit = {
  visitor_id: string;
  widget_id: string;
  country_code: string;
  city: string;
  visit_date: string;
  created_at: string;
};

export type AdminSiteVisitors = {
  days: number;
  total_visitors: number;
  visitors_today: number;
  visitors_7d: number;
  visitors_30d: number;
  total_visits: number;
  daily: AdminSiteVisitorDay[];
  by_country: AdminSiteVisitorCountry[];
  by_widget: AdminSiteVisitorWidget[];
  recent_visits: AdminSiteRecentVisit[];
};

// Real visitor feedback rows from the widget_feedback table, newest
// first. Only rows the owner actually received - never sample data.
export type FeedbackItem = {
  id: string;
  widget_id: string;
  rating: "helpful" | "not_helpful";
  question: string;
  bot_message: string;
  created_at: string;
};

export type FeedbackList = {
  feedback: FeedbackItem[];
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

async function doRequest(path: string, init?: RequestInit): Promise<Response> {
  const token = getAccessToken();
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
}

async function jsonRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await doRequest(path, init);

  if (response.status === 401) {
    // Issue #17: the access token expired. Refresh once and retry with the
    // new token; if the refresh fails, drop the session and send the user to
    // sign in again instead of leaving a permanent generic load error.
    const refreshed = await refreshSession();
    if (refreshed) {
      const retry = await doRequest(path, init);
      if (retry.ok) return retry.json() as Promise<T>;
      throw new Error(await errorMessage(retry));
    }
    clearSession();
    if (typeof window !== "undefined") {
      sessionStorage.setItem("ragora_session_expired", "1");
      window.location.href = "/login";
    }
    throw new Error("Your session expired. Please sign in again.");
  }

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

export type LeadItem = {
  name: string;
  email: string;
  message: string;
  widget_id: string;
  visitor_id: string;
  timestamp: string;
};

export type LeadList = {
  leads: LeadItem[];
};

export function getLeads(userId: string, opts?: { q?: string; limit?: number; offset?: number }) {
  const params = new URLSearchParams({ user_id: userId });
  if (opts?.q) params.set("q", opts.q);
  if (opts?.limit) params.set("limit", String(opts.limit));
  if (opts?.offset) params.set("offset", String(opts.offset));
  return jsonRequest<LeadList>(`/leads?${params.toString()}`);
}

export function leadsExportUrl(userId: string) {
  return `${API_BASE_URL}/leads/export?user_id=${encodeURIComponent(userId)}`;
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

export async function streamChat(
  userId: string,
  message: string,
  onToken: (token: string) => void,
): Promise<void> {
  // Issue #22: abort a stream stalled with no data for 60s, and retry
  // once when the failure happens before the first token. The retry is
  // pre-first-token only: once tokens flow, a retry would re-insert the
  // question in history. A server error event is never retried.
  let tokensReceived = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    let lastDataAt = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - lastDataAt > 60_000) controller.abort();
    }, 5_000);
    let serverError = false;
    try {
      const token = getAccessToken();
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ user_id: userId, message, stream: true }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(await errorMessage(response));
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        lastDataAt = Date.now();

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const eventLine = event.split("\n").find((line) => line.startsWith("event: "));
          const dataLine = event.split("\n").find((line) => line.startsWith("data: "));
          if (!dataLine) continue;
          const data = dataLine.slice(6);
          if (data === "[DONE]") return;
          if (eventLine?.slice(7) === "error") {
            serverError = true;
            try {
              throw new Error(JSON.parse(data));
            } catch (err) {
              if (err instanceof Error) throw err;
              throw new Error(data);
            }
          }
          try {
            const parsed = JSON.parse(data);
            if (typeof parsed === "string") {
              tokensReceived += 1;
              onToken(parsed);
            }
          } catch {
            tokensReceived += 1;
            onToken(data);
          }
        }
      }
      return;
    } catch (err) {
      // Retry once, only for a transport failure before the first token:
      // a server rejection or error event is never retried.
      const isTransport = err instanceof Error && (err.name === "AbortError" || err instanceof TypeError);
      if (!serverError && tokensReceived === 0 && attempt === 0 && isTransport) continue;
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error("The stream timed out after 60s without new data. Please try again.");
      }
      throw err;
    } finally {
      clearInterval(timer);
    }
  }
}

export function getAdminOverview() {
  return jsonRequest<AdminOverview>("/admin/overview");
}

export function getAdminVisitors(days = 90) {
  return jsonRequest<AdminVisitors>(`/admin/visitors?days=${days}`);
}

export function getAdminSiteVisitors(days = 90) {
  return jsonRequest<AdminSiteVisitors>(`/admin/site-visitors?days=${days}`);
}

export function getFeedback(limit = 100) {
  return jsonRequest<FeedbackList>(`/feedback?limit=${limit}`);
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
