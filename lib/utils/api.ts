export async function apiFetch<T>(url: string, init?: RequestInit, retries = 1): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });

    const data = await response.json();

    if (response.ok) {
      return data as T;
    }

    const raw = typeof data.error === "string" ? data.error : "Request failed";
    const ref = typeof data.ref === "string" ? ` (Ref: ${data.ref})` : "";
    const message =
      raw.split("\n").find((line: string) => line.trim())?.trim() || raw;
    lastError = new Error(`${message}${ref}`);

    if (response.status < 500 || attempt === retries) break;
  }

  throw lastError ?? new Error("Request failed");
}
