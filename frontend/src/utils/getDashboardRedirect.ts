import { PATH_DASHBOARD } from "../constants";

const ROLE_ROUTE_MAP: Record<string, string> = {
  admin: PATH_DASHBOARD.default,
  superadmin: PATH_DASHBOARD.default,
  supplier: PATH_DASHBOARD.UploadData,
  viewer: PATH_DASHBOARD.SearchDownloadData,
  user: PATH_DASHBOARD.default,
};

const normalizeRole = (role?: string): string | null => {
  if (!role) return null;

  return role.toString().trim().toLowerCase();
};

export const getDashboardRedirectPath = (role?: string): string => {
  // Handle case where roles might be undefined or empty
  if (!role) {
    return PATH_DASHBOARD.default;
  }
  
  const normalizedRole = normalizeRole(role);
  
  if (normalizedRole && ROLE_ROUTE_MAP[normalizedRole]) {
    return ROLE_ROUTE_MAP[normalizedRole];
  }
  
  return PATH_DASHBOARD.default;
};

export default getDashboardRedirectPath;
