const BASE = "/api/v1";
const REFRESH_KEY = "social.refreshToken";
const OFFLINE = "Can't reach the server. Check that the backend is running.";

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSessionEnd: () => void = () => {};

export interface Tokens {
    accessToken: string;
    refreshToken: string;
}

export class ApiError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

export const session = {
    save(tokens: Tokens) {
        accessToken = tokens.accessToken;
        localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    },
    clear() {
        accessToken = null;
        localStorage.removeItem(REFRESH_KEY);
    },
    refreshToken: () => localStorage.getItem(REFRESH_KEY),
    onEnd(callback: () => void) {
        onSessionEnd = callback;
    }
};

const send = async (url: string, init: RequestInit): Promise<Response> => {
    let response: Response;

    try {
        response = await fetch(url, init);
    } catch {
        throw new ApiError(0, OFFLINE);
    }

    // The dev proxy answers without JSON when the backend is down
    if (response.status >= 500 && !response.headers.get("content-type")?.includes("json")) {
        throw new ApiError(response.status, OFFLINE);
    }

    return response;
};

// Access tokens last 15 minutes. Each refresh replaces the refresh token,
// so parallel requests must share a single refresh call.
export const refreshSession = (): Promise<boolean> => {
    refreshing ??= runRefresh().finally(() => {
        refreshing = null;
    });

    return refreshing;
};

const runRefresh = async (): Promise<boolean> => {
    const refreshToken = session.refreshToken();

    if (!refreshToken) return false;

    const response = await send(`${BASE}/auth/refresh-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken })
    });

    if (response.ok) {
        session.save((await response.json()).tokens);
        return true;
    }

    // Another tab may have refreshed first
    const latest = session.refreshToken();
    return latest && latest !== refreshToken ? runRefresh() : false;
};

const readError = (body: any): string => {
    if (Array.isArray(body?.errors) && body.errors.length > 0) {
        return body.errors
            .map((issue: any) => {
                const field = issue.path?.join(".");
                return field ? `${field}: ${issue.message}` : issue.message;
            })
            .join("\n");
    }

    return body?.message ?? "Something went wrong. Try again.";
};

export const api = async <T = unknown>(
    method: "GET" | "POST" | "PATCH" | "DELETE",
    path: string,
    body?: unknown,
    isRetry = false
): Promise<T> => {
    const isForm = body instanceof FormData;
    const headers: Record<string, string> = {};

    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    if (body && !isForm) headers["Content-Type"] = "application/json";

    const response = await send(BASE + path, {
        method,
        headers,
        body: isForm ? body : body ? JSON.stringify(body) : undefined
    });

    if (response.status === 401 && !path.startsWith("/auth/") && !isRetry) {
        if (await refreshSession()) return api<T>(method, path, body, true);

        session.clear();
        onSessionEnd();
        throw new ApiError(401, "Your session ended. Log in again.");
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) throw new ApiError(response.status, readError(data));

    return data as T;
};

export const errorText = (error: unknown): string =>
    error instanceof Error ? error.message : "Something went wrong. Try again.";
