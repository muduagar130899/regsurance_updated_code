import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { MenuProps } from 'antd';
import { Menu } from 'antd';
import {
  DashboardOutlined,
  DatabaseOutlined,
  UploadOutlined,
  SearchOutlined,
  FileTextOutlined,
  TeamOutlined,
  UsergroupAddOutlined,
  CloudUploadOutlined,
  BarChartOutlined,
  ToolOutlined,
  UserOutlined,
  EditOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import { PATH_DASHBOARD } from '../../../constants/routes.ts';
import { getOpenKeysFromPath, getSelectedKeyFromPath } from './sidebarHighlighter.ts';
import '../index.scss';

type MenuItem = Required<MenuProps>['items'][number];

const getItem = (
  label: React.ReactNode,
  key: React.Key,
  icon?: React.ReactNode,
  children?: MenuItem[],
  type?: "group"
): MenuItem => {
  return {
    key,
    icon,
    children,
    label,
    type,
  } as MenuItem;
};

const getAdminMenuItems = (): MenuProps["items"] => [
    getItem(
      <Link to={PATH_DASHBOARD.default}>Dashboard</Link>,
    "default",
    <DashboardOutlined />
    ),
  getItem(
    "Data Management",
    "data-management",
    <DatabaseOutlined />,
    [
    getItem(
        <Link to={PATH_DASHBOARD.UploadData}>Upload Data</Link>,
        "upload-data",
        <UploadOutlined />
    ),
    getItem(
        <Link to={PATH_DASHBOARD.SearchDownloadData}>Search & Download</Link>,
        "search-download-data",
        <SearchOutlined />
    ),
    getItem(
      <Link to={PATH_DASHBOARD.RecentSearches}>Recent Searches</Link>,
      "recent-searches",
      <HistoryOutlined />
    ),
    getItem(
      <Link to={PATH_DASHBOARD.Documents}>Documents</Link>,
        "documents",
        <FileTextOutlined />
      ),
    ]
  ),
  getItem(
    "User Management",
    "user-management",
    <TeamOutlined />,
    [
      getItem(
        <Link to={PATH_DASHBOARD.ViewAdmins}>Admins</Link>,
        "view-admins",
        <UserOutlined />
      ),
      getItem(
        <Link to={PATH_DASHBOARD.ViewSuppliers}>Suppliers</Link>,
        "view-suppliers",
        <UsergroupAddOutlined />
      ),
      getItem(
        <Link to={PATH_DASHBOARD.ViewEndUsers}>End Users</Link>,
        "view-end-users",
        <UsergroupAddOutlined />
      ),
    ]
  ),
  getItem(
    "Log Management",
    "log-management",
    <BarChartOutlined />,
    [
      getItem(
        <Link to={PATH_DASHBOARD.UserActivityLogs}>User Activity</Link>,
        "user-activity-logs",
        <BarChartOutlined />
      ),
      getItem(
        <Link to={PATH_DASHBOARD.DataActivityLogs}>Data Activity</Link>,
        "data-activity-logs",
        <CloudUploadOutlined />
      ),
    ]
    ),
    getItem(
    <Link to={PATH_DASHBOARD.EditData}>Modify Data Entries</Link>,
    "edit-data",
    <EditOutlined />
  ),
    getItem(
    <Link to={PATH_DASHBOARD.Troubleshoot}>Troubleshoot</Link>,
    "troubleshoot",
    <ToolOutlined />
  ),
];

const AdminSidebar: React.FC = () => {
  const location = useLocation();
  const items = getAdminMenuItems();
  
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [openKeys, setOpenKeys] = useState<string[]>([]);

  useEffect(() => {
    const key = getSelectedKeyFromPath(location.pathname);
    if (key) {
      setSelectedKeys([key]);
    }
    
    const parentKeys = getOpenKeysFromPath(location.pathname);
    if (parentKeys.length > 0) {
      setOpenKeys(parentKeys);
    }
  }, [location.pathname]);

  const handleOpenChange = (keys: string[]) => {
    const latestOpenKey = keys.find((key) => !openKeys.includes(key));

    if (latestOpenKey) {
      setOpenKeys([latestOpenKey]);

      const currentSelectedKey = selectedKeys[0];
      if (currentSelectedKey) {
        const childToParentMap: Record<string, string> = {
          'upload-data': 'data-management',
          'search-download-data': 'data-management',
          'recent-searches': 'data-management',
          'documents': 'data-management',
          'supplier-users': 'user-management',
          'view-users': 'user-management',
          'user-activity-logs': 'log-management',
          'data-activity-logs': 'log-management',
        };

        const currentParent = childToParentMap[currentSelectedKey];
        if (currentParent && currentParent !== latestOpenKey) {
          setSelectedKeys([]);
        }
      }
    } else {
      setOpenKeys(keys);
    }
  };

  return (
    <Menu
      mode="inline"
      style={{ width: 256, border: 'none' }}
      items={items}
      selectedKeys={selectedKeys}
      openKeys={openKeys}
      onOpenChange={handleOpenChange}
    />
  );
};

export default AdminSidebar;
