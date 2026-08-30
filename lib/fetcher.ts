/**
 * TypeScript Enterprise Fetcher Wrapper
 * Features: Exponential backoff retries, configurable timeouts, error mapping,
 * auto 401 redirection, and toast integration.
 */

export interface FetcherOptions extends RequestInit {
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  showErrorToast?: boolean;
  cacheKey?: string;
  cacheTTL?: number;
}

export interface ApiErrorResponse {
  message?: string;
  code?: string;
  errors?: Array<{ field: string; message: string }>;
}

export class ApiError extends Error {
  status: number;
  data?: ApiErrorResponse;

  constructor(message: string, status: number, data?: ApiErrorResponse) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export async function fetcher<T = any>(
  url: string,
  options: FetcherOptions = {}
): Promise<T> {
  const {
    timeout = 10000,
    retries = 3,
    retryDelay = 500,
    showErrorToast = true,
    cacheKey,
    cacheTTL = 300000,
    ...fetchOptions
  } = options;

  if (cacheKey && (!fetchOptions.method || fetchOptions.method.toUpperCase() === "GET")) {
    try {
      const cached = localStorage.getItem(`cache_${cacheKey}`);
      if (cached) {
        const { timestamp, data } = JSON.parse(cached);
        if (Date.now() - timestamp < cacheTTL) {
          return data as T;
        }
      }
    } catch (e) {
      // Ignore cache errors
    }
  }

  let attempt = 0;

  while (attempt < retries) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        signal: controller.signal,
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
          ...(fetchOptions.headers || {})
        }
      });

      clearTimeout(timeoutId);

      if (response.status === 401) {
        if (typeof window !== "undefined") {
          window.location.href = `/admin/login?returnTo=${encodeURIComponent(window.location.pathname)}`;
        }
        throw new ApiError("Unauthorized", 401);
      }

      if (response.status === 403) {
        throw new ApiError("Access forbidden (403)", 403);
      }

      if (!response.ok) {
        let errorData: ApiErrorResponse | undefined;
        try {
          errorData = await response.json();
        } catch (e) {}

        const message = errorData?.message || `Request failed with status ${response.status}`;

        if (response.status >= 500 && attempt < retries - 1) {
          attempt++;
          const backoff = retryDelay * Math.pow(2, attempt) + Math.random() * 200;
          await new Promise((resolve) => setTimeout(resolve, backoff));
          continue;
        }

        throw new ApiError(message, response.status, errorData);
      }

      const data = (await response.json()) as T;

      if (cacheKey) {
        try {
          localStorage.setItem(
            `cache_${cacheKey}`,
            JSON.stringify({ timestamp: Date.now(), data })
          );
        } catch (e) {}
      }

      return data;
    } catch (error: any) {
      clearTimeout(timeoutId);

      if (error.name === "AbortError") {
        if (attempt < retries - 1) {
          attempt++;
          await new Promise((resolve) => setTimeout(resolve, retryDelay * Math.pow(2, attempt)));
          continue;
        }
        throw new ApiError("Request timed out", 408);
      }

      if (attempt >= retries - 1 || error instanceof ApiError) {
        throw error;
      }

      attempt++;
      await new Promise((resolve) => setTimeout(resolve, retryDelay * Math.pow(2, attempt)));
    }
  }

  throw new ApiError("Maximum retry attempts exceeded", 500);
}
