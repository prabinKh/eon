/**
 * A readable reason from a failed API call: the server's own message (DRF errors such as
 * {"downloads": ["…"]} or {"detail": "…"}) instead of "Request failed with status code 400".
 */
export const getApiErrorMessage = (error: unknown, fallback = "Something went wrong."): string => {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  const label = (key: string) => key.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  const flatten = (value: unknown): string[] =>
    typeof value === "string" ? [value]
      : Array.isArray(value) ? value.flatMap(flatten)
      : value && typeof value === "object" ? Object.values(value).flatMap(flatten)
      : [];
  if (typeof data === "string" && data.trim() && !data.trim().startsWith("<")) return data.trim().slice(0, 300);
  if (data && typeof data === "object") {
    const parts = Object.entries(data as Record<string, unknown>).map(([key, value]) => {
      const text = flatten(value).join(" ");
      return ["detail", "error", "message", "non_field_errors"].includes(key) ? text : `${label(key)}: ${text}`;
    }).filter(Boolean);
    if (parts.length) return parts.join(" · ").slice(0, 300);
  }
  return (error as Error)?.message || fallback;
};

export const handleApiError = (error: unknown) => {
  console.error("API Error:", error);
  // You can add more sophisticated error handling here, 
  // like showing a toast or redirecting to login if it's a 401
};
