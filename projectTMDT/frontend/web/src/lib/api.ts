import type { ApiErrorBody } from "@/types/d1";
import { generateIdempotencyKey } from "./format";

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message || "Có lỗi xảy ra khi kết nối máy chủ.");
    this.status = status;
    this.code = body.code || `HTTP_${status}`;
  }
}

type CsrfResponse = { token: string; headerName: string } | null;
let cachedCsrf: CsrfResponse = null;
let csrfRequest: Promise<CsrfResponse> | null = null;

export function clearCsrfCache() {
  cachedCsrf = null;
  csrfRequest = null;
}

export async function ensureCsrfToken(): Promise<{ token: string; headerName: string } | null> {
  if (cachedCsrf) return cachedCsrf;
  if (csrfRequest) return csrfRequest;
  const request = fetch("/api/v1/auth/csrf", { credentials: "include", cache: "no-store" })
    .then(async (response) => response.ok ? await response.json() as CsrfResponse : null)
    .catch(() => null)
    .then((data) => {
      if (csrfRequest === request) {
        cachedCsrf = data;
        csrfRequest = null;
      }
      return data;
    });
  csrfRequest = request;
  return request;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    idempotent?: boolean;
    idempotencyKey?: string;
  } = {}
): Promise<T> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (method !== "GET") {
    const csrf = await ensureCsrfToken();
    if (csrf) {
      headers[csrf.headerName] = csrf.token;
    }
    if (options.idempotent) {
      headers["Idempotency-Key"] = options.idempotencyKey ?? generateIdempotencyKey();
    }
  }

  const res = await fetch(path, {
    method,
    headers,
    credentials: "include",
    cache: "no-store",
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiClientError(res.status, { code: "INVALID_API_RESPONSE", message: "Không đọc được phản hồi từ máy chủ." });
  }

  if (!res.ok) {
    if (parsed.code === "CSRF_INVALID") clearCsrfCache();
    throw new ApiClientError(res.status, {
      code: parsed.code || `HTTP_${res.status}`,
      message: parsed.message || res.statusText,
    });
  }

  return parsed as T;
}

/**
 * Frontend Event Tracking (POST /api/v1/events)
 * FE chỉ gửi: page_view, product_view, add_to_cart, begin_checkout
 * (quiz_completed, purchase, renewal_paid do backend tự ghi).
 */
export async function trackEvent(
  eventType: "page_view" | "product_view" | "add_to_cart" | "begin_checkout",
  payload: { skuId?: string; planSlug?: string; path?: string } = {}
) {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const storedUtm = sessionStorage.getItem("d1_utm");
    const utm = storedUtm ? JSON.parse(storedUtm) : {};
    if (params.get("utm_source")) {
      utm.utmSource = params.get("utm_source");
      utm.utmMedium = params.get("utm_medium") || "";
      utm.utmCampaign = params.get("utm_campaign") || "";
      sessionStorage.setItem("d1_utm", JSON.stringify(utm));
    }
    const deviceType = window.innerWidth < 768 ? "MOBILE" : "DESKTOP";
    await apiRequest("/api/v1/events", {
      method: "POST",
      body: {
        eventId: generateIdempotencyKey(),
        eventType,
        deviceType,
        path: payload.path || window.location.pathname,
        skuId: payload.skuId,
        planSlug: payload.planSlug,
        ...utm,
      },
    });
  } catch {
    // Không chặn trải nghiệm người dùng khi chạy chế độ demo chưa nối backend
  }
}
