/**
 * Shared React Query key factories for consistent cache invalidation.
 */
export const queryKeys = {
  spaces: (params) => (params ? ["spaces", params] : ["spaces"]),
  space: (id) => ["space", id],
  availability: (id, date) => ["availability", id, date],
  myBookings: (params) => (params ? ["bookings", "my", params] : ["bookings", "my"]),
  adminSpaces: ["admin-spaces"],
  adminBookings: (params) => (params ? ["admin-bookings", params] : ["admin-bookings"]),
  adminMaintenance: ["admin-maintenance"],
};

export default queryKeys;
