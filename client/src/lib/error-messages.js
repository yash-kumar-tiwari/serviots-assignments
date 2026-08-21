const ERROR_MESSAGES = {
  BOOKING_CONFLICT: "This time slot is no longer available.",
  MAINTENANCE_CONFLICT: "This space is unavailable during the selected time.",
  UNAUTHORIZED: "Please sign in again.",
  FORBIDDEN: "You do not have permission to perform this action.",
  NOT_FOUND: "The requested resource was not found.",
  DUPLICATE_EMAIL: "An account with this email already exists.",
  INVALID_CREDENTIALS: "Invalid email or password.",
  VALIDATION_ERROR: "Please check your input and try again.",
  BOOKING_NOT_FOUND: "Booking not found.",
  BOOKING_ALREADY_CANCELLED: "This booking is already cancelled.",
  BOOKING_NOT_PENDING: "This booking cannot be modified.",
  BOOKING_ALREADY_APPROVED: "This booking is already approved.",
  PAST_BOOKING: "Cannot modify a past booking.",
  INVALID_TIME_RANGE: "Invalid time range. Please select valid start and end times.",
  SPACE_UNAVAILABLE: "This space is currently unavailable.",
  SPACE_NOT_FOUND: "Space not found.",
  SPACE_INACTIVE: "This space is currently inactive.",
  MAINTENANCE_BOOKING_CONFLICT: "Cannot schedule maintenance over an existing booking.",
  OVERLAPPING_MAINTENANCE: "This maintenance window overlaps another window.",
  REFRESH_TOKEN_MISSING: "Your session has expired. Please sign in again.",
  REFRESH_TOKEN_EXPIRED: "Your session has expired. Please sign in again.",
  REFRESH_TOKEN_REUSE_DETECTED: "Session security issue. Please sign in again.",
  INTERNAL_ERROR: "Something went wrong. Please try again.",
  RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
};

export function getErrorMessage(error) {
  const code = error?.response?.data?.code;
  const message = error?.response?.data?.message;

  if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  if (message) return message;
  if (error?.response?.status === 401) return ERROR_MESSAGES.UNAUTHORIZED;
  if (error?.response?.status === 403) return ERROR_MESSAGES.FORBIDDEN;
  if (error?.response?.status === 404) return ERROR_MESSAGES.NOT_FOUND;
  if (error?.response?.status === 429) return ERROR_MESSAGES.RATE_LIMITED;
  if (!error?.response) return "Network error. Please check your connection.";
  return ERROR_MESSAGES.INTERNAL_ERROR;
}

export default ERROR_MESSAGES;
