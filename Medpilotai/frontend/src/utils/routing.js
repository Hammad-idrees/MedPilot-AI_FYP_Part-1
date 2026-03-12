export const ROLE_TO_DASHBOARD = {
  SYSTEM_ADMIN: "/dashboard/admin",
  DOCTOR: "/dashboard/doctor",
  RECEPTIONIST: "/receptionist/patients/create",
};

export function getDashboardPathForRole(role) {
  return ROLE_TO_DASHBOARD[role] || "/login";
}

