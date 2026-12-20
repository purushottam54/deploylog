/**
 * Normalizes API errors into a general message and a field-to-message map.
 * Supports both array format [{ field, message }] and object format { field: message }.
 */
export function extractApiErrors(error, fallback = "Something went wrong") {
  const data = error.response?.data;

  if (!data) {
    return { message: error.message || fallback, fieldErrors: {} };
  }

  const fieldErrors = {};

  if (Array.isArray(data.errors)) {
    for (const item of data.errors) {
      if (item.field && item.message) {
        fieldErrors[item.field] = item.message;
      }
    }
  } else if (data.errors && typeof data.errors === "object") {
    for (const [field, msg] of Object.entries(data.errors)) {
      fieldErrors[field] = Array.isArray(msg) ? msg[0] : String(msg);
    }
  }

  return {
    message: data.message || fallback,
    fieldErrors,
  };
}

/**
 * Formats an ISO date string into a concise local date/time string.
 */
export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
