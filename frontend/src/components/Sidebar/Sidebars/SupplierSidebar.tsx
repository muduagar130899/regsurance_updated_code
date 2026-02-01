import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { MenuProps } from 'antd';
import { Menu } from 'antd';
import { UploadOutlined, SearchOutlined, DashboardOutlined, DatabaseOutlined, UsergroupAddOutlined, HistoryOutlined, EditOutlined } from '@ant-design/icons';
import { PATH_DASHBOARD } from '../../../constants/routes.ts';
import { getSelectedKeyFromPath, getOpenKeysFromPath } from './sidebarHighlighter.ts';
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

const getSupplierMenuItems = (): MenuProps["items"] => {
  return [
    getItem(
      <Link to={PATH_DASHBOARD.default}>Dashboard</Link>,
      "default",
      <DashboardOutlined />
    ),
    // getItem(
    //   "Data Management",
    //   "data",
    //   <DatabaseOutlined />,
    //   [
    //     getItem(
    //       <Link to={PATH_DASHBOARD.UploadData}>Upload Data</Link>,
    //       "upload-data",
    //       <UploadOutlined />
    //     ),
    //     getItem(
    //       <Link to={PATH_DASHBOARD.SearchDownloadData}>Search & Download</Link>,
    //       "search-download-data",
    //       <SearchOutlined />
    //     ),
    //     getItem(
    //       <Link to={PATH_DASHBOARD.RecentSearches}>Recent Searches</Link>,
    //       "recent-searches",
    //       <HistoryOutlined />
    //     )
    //   ]
    // ),
    getItem(
      <Link to={PATH_DASHBOARD.UploadData} >Upload Data</Link>,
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
      <Link to={PATH_DASHBOARD.MyEndUsers}>My End Users</Link>,
      "my-end-users",
      <UsergroupAddOutlined />
    ),
    // getItem(
    //   <Link to={PATH_DASHBOARD.EditData}>Modify Data Entries</Link>,
    //   "edit-data",
    //   <EditOutlined />
    // ),
  ];
};



const SupplierSidebar: React.FC = () => {
  const location = useLocation();
  const items = getSupplierMenuItems();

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
    // Only allow one submenu to be open at a time
    // Find the most recently opened key
    const latestOpenKey = keys.find(key => !openKeys.includes(key));

    if (latestOpenKey) {
      // A new submenu was opened, close all others and keep only this one
      setOpenKeys([latestOpenKey]);

      // Clear selectedKeys if switching to a different hierarchy
      // This ensures the highlight moves to the new hierarchy immediately
      const currentSelectedKey = selectedKeys[0];
      if (currentSelectedKey) {
        // Map current selected key to its parent hierarchy
        const childToParentMap: Record<string, string> = {
          'upload-data': 'data',
          'search-download-data': 'data',
          'recent-searches': 'data',
        };

        const currentParent = childToParentMap[currentSelectedKey];

        // If the currently selected item belongs to a different parent hierarchy,
        // clear the selection so highlight doesn't persist on old menu item
        if (currentParent && currentParent !== latestOpenKey) {
          setSelectedKeys([]);
        }
      }
    } else {
      // A submenu was closed, update openKeys accordingly
      setOpenKeys(keys);
    }
  };

  return (
    <Menu
      mode="horizontal"
      items={items}
      selectedKeys={selectedKeys}
      style={{
        width: "100%",
        borderBottom: "none",
        display: "flex",
        justifyContent: "center", //  center items
      }}
    />

  );
};

export default SupplierSidebar;
