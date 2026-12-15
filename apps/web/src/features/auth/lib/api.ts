export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  csrfToken?: string | null;
}

interface ApiResult<T> {
  data: T;
  csrfToken: string | null;
}

function errorMessage(payload: unknown): string {
  if (typeof payload === "object" && payload !== null && "detail" in payload) {
    const detail = payload.detail;
    if (typeof detail === "string") {
      return detail;
    }
    if (Array.isArray(detail)) {
      const firstMessage = detail.find(
        (item: unknown) =>
          typeof item === "object" &&
          item !== null &&
          "msg" in item &&
          typeof item.msg === "string",
      );
      if (firstMessage && "msg" in firstMessage) {
        return firstMessage.msg;
      }
    }
  }
  return "The request could not be completed.";
}

export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {},
): Promise<ApiResult<T>> {
  const headers = new Headers({ Accept: "application/json" });
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.csrfToken) {
    headers.set("X-CSRF-Token", options.csrfToken);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      cache: "no-store",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError(
        "Unable to reach Worksi. Check your connection and try again.",
        0,
      );
    }
    throw error;
  }

  const responseText = await response.text();
  let payload: unknown;
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new ApiError("The server returned an invalid response.", response.status);
      }
      throw error;
    }
  }

  if (!response.ok) {
    throw new ApiError(errorMessage(payload), response.status);
  }

  return {
    data: payload as T,
    csrfToken: response.headers.get("X-CSRF-Token"),
  };
}
