const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4300/api";
const NETWORK_ERROR_MESSAGE = "Unable to reach the server. Please check your connection and try again.";

export type QueryValue = string | number | boolean;
type RequestBody = Record<string, unknown>;

interface RequestOptions {
    body?: RequestBody;
    queryParams?: Record<string, QueryValue>;
    _retried?: boolean;
}

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

function startLoader() {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("loader:start"));
    }
}

function stopLoader() {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("loader:stop"));
    }
}

export function getErrorMessage(error: unknown, fallback: string) {
    if (!(error instanceof Error) || !error.message) return fallback;
    const message = error.message.trim();
    const normalizedMessage = message.toLowerCase();
    if (
        !message ||
        message === "Request failed" ||
        message.startsWith("Cannot read properties") ||
        normalizedMessage === "failed to fetch" ||
        normalizedMessage.includes("fetch failed") ||
        normalizedMessage.includes("networkerror") ||
        normalizedMessage.includes("load failed")
    ) {
        return NETWORK_ERROR_MESSAGE;
    }
    return message;
}

function getApiErrorMessage(data: unknown) {
    if (!data || typeof data !== "object") return "Request failed";

    const payload = data as { message?: unknown; errors?: unknown };
    if (Array.isArray(payload.errors)) {
        const errors = payload.errors
            .filter((error): error is string => typeof error === "string" && error.trim().length > 0)
            .map((error) => error.trim());
        if (errors.length > 0) return errors.join("\n");
    }

    if (typeof payload.message === "string" && payload.message.trim()) {
        return payload.message.trim();
    }

    return "Request failed";
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
    if (typeof window === "undefined") return null;
    if (!refreshPromise) {
        refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                "x-requested-with": "InterestHubFrontend",
            },
        })
            .then(async (res) => {
                if (!res.ok) return null;
                const payload = (await res.json().catch(() => null)) as { token?: string } | null;
                if (payload?.token) {
                    localStorage.setItem("token", payload.token);
                    return payload.token;
                }
                return null;
            })
            .catch(() => null)
            .finally(() => {
                refreshPromise = null;
            });
    }
    return refreshPromise;
}

export const request = async <T>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    endpoint: string,
    options: RequestOptions = {}
): Promise<T> => {
    startLoader();
    try {
        const url = new URL(`${API_BASE}${endpoint}`);
        Object.entries(options.queryParams || {}).forEach(([key, value]) => {
            url.searchParams.append(key, String(value));
        });

        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "x-requested-with": "InterestHubFrontend",
        };
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        if (token) headers.Authorization = `Bearer ${token}`;

        let response: Response;
        try {
            response = await fetch(url.toString(), {
                method,
                headers,
                credentials: "include",
                body: options.body ? JSON.stringify(options.body) : undefined,
            });
        } catch {
            throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
        }

        if (
            response.status === 401 &&
            !options._retried &&
            typeof window !== "undefined" &&
            !endpoint.startsWith("/auth/") &&
            Boolean(token)
        ) {
            const refreshed = await tryRefreshAccessToken();
            if (refreshed) {
                return await request<T>(method, endpoint, { ...options, _retried: true });
            }
        }

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new ApiError(getApiErrorMessage(data), response.status);
        }

        if (response.status === 204) return undefined as T;
        return await response.json() as T;
    } finally {
        stopLoader();
    }
};
