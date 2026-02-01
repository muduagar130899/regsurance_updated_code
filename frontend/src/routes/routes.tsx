import { createBrowserRouter } from "react-router-dom";
import { DashboardLayout, GuestLayout } from "../layouts/index.ts";
import { Documents } from "../pages/Documents/Documents.tsx";
import { EndUsers } from "../pages/EndUsers/EndUsers.tsx";
import { Dashboard, ErrorPage, Login } from "../pages/index.ts";
import { Troubleshoot } from "../pages/Troubleshoot/Troubleshoot.tsx";
import UploadData from "../pages/UploadData/UploadData.tsx";
import SearchDownload from "../pages/SearchDownload/index.tsx";
import ModifyDataEntry from "../pages/ModifyDataEntry/index.tsx";
import RecentSearches from "../pages/RecentSearches/index.tsx";
import UserActivityLogs from "../pages/ActivityLogs/UserActivityLogs/index.tsx";
import DataActivityLogs from "../pages/ActivityLogs/DataActivityLogs/index.tsx";
import ViewUsers from "../pages/UserManagement/ViewUsers/index.tsx";
import ViewAdmins from "../pages/UserManagement/ViewUsers/Admins.tsx";
import ViewSuppliers from "../pages/UserManagement/ViewUsers/Suppliers.tsx";
import ViewEndUsers from "../pages/UserManagement/ViewUsers/EndUsers.tsx";
import AuthCallback from "../pages/AuthCallback/AuthCallback.tsx";

// Create the router
const router = createBrowserRouter([
  {
    path: "/",
    element: <GuestLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        index: true,
        path: "",
        element: <Login />,
      },
      {
        path: "auth/callback",
        element: <AuthCallback />,
      },
    ],
  },
  {
    path: "/dashboard",
    element: <DashboardLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        index: true,
        path: "default",
        element: <Dashboard />,
      },
      { path: "users", element: <ViewEndUsers /> },
      { path: "logs/user-activity", element: <UserActivityLogs /> },
      { path: "logs/data-activity", element: <DataActivityLogs /> },
      { path: "troubleshoot", element: <Troubleshoot /> },
      { path: "end-users", element: <EndUsers /> },
      { path: "documents", element: <Documents /> },
      { path: "supplier-users", element: <ViewSuppliers /> },

      { path: "upload-data", element: <UploadData /> },
      { path: "search-download-data", element: <SearchDownload /> },
      { path: "edit-data", element: <ModifyDataEntry /> },
      { path: "recent-searches", element: <RecentSearches /> },
      
      { path: "user-management/view-users", element: <ViewUsers /> },
      { path: "user-management/view-admins", element: <ViewAdmins /> },
      { path: "user-management/view-suppliers", element: <ViewSuppliers /> },
      { path: "user-management/view-end-users", element: <ViewEndUsers /> },
      { path: "my-end-users", element: <ViewEndUsers /> },
    ],
  },
]);

export default router;
