import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { MenuProps } from 'antd';
import { Menu } from 'antd';
import { HistoryOutlined } from '@ant-design/icons';
import { PATH_DASHBOARD } from '../../../constants/routes.ts';
import { getSelectedKeyFromPath } from './sidebarHighlighter.ts';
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

const getUserMenuItems = (): MenuProps["items"] => {
  return [
    getItem(
      <Link to={PATH_DASHBOARD.default}>Dashboard</Link>,
      "default"
    ),
    getItem(
      <Link to={PATH_DASHBOARD.Documents}>Documents</Link>,
      "documents"
    ),
    getItem(
      <Link to={PATH_DASHBOARD.RecentSearches}>Recent Searches</Link>,
      "recent-searches",
      <HistoryOutlined />
    ),
  ];
};

interface LevelKeysProps {
  key?: string;
  children?: LevelKeysProps[];
}

const getLevelKeys = (items1: LevelKeysProps[]) => {
  const key: Record<string, number> = {};
  const func = (items2: LevelKeysProps[], level = 1) => {
    items2.forEach((item) => {
      if (item.key) {
        key[item.key] = level;
      }
      if (item.children) {
        func(item.children, level + 1);
      }
    });
  };
  func(items1);
  return key;
};

const UserSidebar: React.FC = () => {
  const location = useLocation();
  const items = getUserMenuItems();
  
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  useEffect(() => {
    const key = getSelectedKeyFromPath(location.pathname);
    if (key) {
      setSelectedKeys([key]);
    }
  }, [location.pathname]);

  return (
    <Menu
      mode="inline"
      style={{ width: 256, border: 'none' }}
      items={items}
      selectedKeys={selectedKeys}
    />
  );
};

export default UserSidebar;
