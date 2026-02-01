const path = (root: string, sublink: string) => {
  return `${root}${sublink}`;
}

const ROOTS_DASHBOARD = "/dashboard";
const ROOTS_AUTH = "/auth";
const ROOTS_ERRORS = "/errors";

export const PATH_DASHBOARD = {
  default: path(ROOTS_DASHBOARD, "/default"),
  Users: path(ROOTS_DASHBOARD, "/users"),
  UserActivityLogs: path(ROOTS_DASHBOARD, "/logs/user-activity"),
  DataActivityLogs: path(ROOTS_DASHBOARD, "/logs/data-activity"),
  Troubleshoot: path(ROOTS_DASHBOARD, "/troubleshoot"),
  EndUsers: path(ROOTS_DASHBOARD, "/end-users"),
  Documents: path(ROOTS_DASHBOARD, "/documents"),
  SupplierUsers: path(ROOTS_DASHBOARD, "/supplier-users"),

  UploadData: path(ROOTS_DASHBOARD, "/upload-data"),
  SearchDownloadData: path(ROOTS_DASHBOARD, "/search-download-data"),
  EditData: path(ROOTS_DASHBOARD, "/edit-data"),
  RecentSearches: path(ROOTS_DASHBOARD, "/recent-searches"),
  
  ViewUsers: path(ROOTS_DASHBOARD, "/user-management/view-users"),
  ViewAdmins: path(ROOTS_DASHBOARD, "/user-management/view-admins"),
  ViewSuppliers: path(ROOTS_DASHBOARD, "/user-management/view-suppliers"),
  ViewEndUsers: path(ROOTS_DASHBOARD, "/user-management/view-end-users"),
  MyEndUsers: path(ROOTS_DASHBOARD, "/my-end-users"),
};

export const PATH_AUTH = {
  root: ROOTS_AUTH,
  signin: path(ROOTS_AUTH, "/signin"),
};

export const PATH_ERROR = {
  root: ROOTS_ERRORS,
  error400: path(ROOTS_ERRORS, "/400"),
  error403: path(ROOTS_ERRORS, "/403"),
  error404: path(ROOTS_ERRORS, "/404"),
  error500: path(ROOTS_ERRORS, "/500"),
  error503: path(ROOTS_ERRORS, "/503"),
};
