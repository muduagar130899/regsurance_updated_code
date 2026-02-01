import { PATH_DASHBOARD } from '../../../constants/routes';

/**
 * Maps a URL pathname to the corresponding menu key
 * @param pathname - Current pathname from useLocation()
 * @returns The menu key string or null if no match
 */
export const getSelectedKeyFromPath = (pathname: string): string | null => {
  // Remove leading/trailing slashes and normalize
  const normalizedPath = pathname.replace(/^\/+|\/+$/g, '');
  
  // Handle root dashboard path (/dashboard) - treat as default
  if (normalizedPath === 'dashboard') {
    return 'default';
  }
  
  // Map pathname to menu key
  const pathToKeyMap: Record<string, string> = {
    [PATH_DASHBOARD.default.replace(/^\/+|\/+$/g, '')]: 'default',
    [PATH_DASHBOARD.Users.replace(/^\/+|\/+$/g, '')]: 'users',
    [PATH_DASHBOARD.UserActivityLogs.replace(/^\/+|\/+$/g, '')]: 'user-activity-logs',
    [PATH_DASHBOARD.DataActivityLogs.replace(/^\/+|\/+$/g, '')]: 'data-activity-logs',
    [PATH_DASHBOARD.Troubleshoot.replace(/^\/+|\/+$/g, '')]: 'troubleshoot',
    [PATH_DASHBOARD.EndUsers.replace(/^\/+|\/+$/g, '')]: 'end-users',
    [PATH_DASHBOARD.Documents.replace(/^\/+|\/+$/g, '')]: 'documents',
    [PATH_DASHBOARD.SupplierUsers.replace(/^\/+|\/+$/g, '')]: 'supplier-users',
    [PATH_DASHBOARD.UploadData.replace(/^\/+|\/+$/g, '')]: 'upload-data',
    [PATH_DASHBOARD.SearchDownloadData.replace(/^\/+|\/+$/g, '')]: 'search-download-data',
    [PATH_DASHBOARD.EditData.replace(/^\/+|\/+$/g, '')]: 'edit-data',
    [PATH_DASHBOARD.RecentSearches.replace(/^\/+|\/+$/g, '')]: 'recent-searches',
    [PATH_DASHBOARD.ViewUsers.replace(/^\/+|\/+$/g, '')]: 'view-users',
    [PATH_DASHBOARD.ViewAdmins.replace(/^\/+|\/+$/g, '')]: 'view-admins',
    [PATH_DASHBOARD.ViewSuppliers.replace(/^\/+|\/+$/g, '')]: 'view-suppliers',
    [PATH_DASHBOARD.ViewEndUsers.replace(/^\/+|\/+$/g, '')]: 'view-end-users',
    [PATH_DASHBOARD.MyEndUsers.replace(/^\/+|\/+$/g, '')]: 'my-end-users',
  };

  return pathToKeyMap[normalizedPath] || null;
};

/**
 * Gets the openKeys (parent submenu keys) that should be expanded based on pathname
 * @param pathname - Current pathname from useLocation()
 * @returns Array of parent menu keys that should be open
 */
export const getOpenKeysFromPath = (pathname: string): string[] => {
  const selectedKey = getSelectedKeyFromPath(pathname);
  
  // Map child keys to their parent openKeys
  const childToParentMap: Record<string, string[]> = {
    'upload-data': ['data', 'data-management'],
    'search-download-data': ['data', 'data-management'],
    'recent-searches': ['data', 'data-management'],
    'documents': ['data-management'],
    'view-users': ['user-management'],
    'view-admins': ['user-management'],
    'view-suppliers': ['user-management'],
    'view-end-users': ['user-management'],
    'supplier-users': ['user-management'],
    'end-users': ['user-management'],
    'user-activity-logs': ['log-management'],
    'data-activity-logs': ['log-management'],
  };

  return childToParentMap[selectedKey || ''] || [];
};
