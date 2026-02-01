import React, { createContext } from 'react';
import type { ReactNode } from 'react';
import { notification } from 'antd';
import type { NotificationArgsProps } from 'antd';
import type { NotificationMetadata } from '../../constants/notifications';
import { inferNotificationFromLegacyResponse } from '../../utils/notificationHelper';
import './index.scss';

type NotificationPlacement = NotificationArgsProps['placement'];

interface BackendResponseWithNotification {
  success?: boolean;
  notification?: NotificationMetadata;
  statusCode?: number;
  message?: string; // Legacy support
  error?: string; // Legacy support
  data?: unknown;
  status?: number; // Axios response status (for error handling)
}

interface NotificationContextType {
  show: (responseData: unknown) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [api, contextHolder] = notification.useNotification();

  const showNotification = (
    type: 'success' | 'error' | 'warning' | 'info',
    message: string,
    description?: string
  ) => {
    const config = {
      message,
      description,
      placement: 'topRight' as NotificationPlacement
    };

    switch (type) {
      case 'success':
        api.success(config);
        break;
      case 'error':
        api.error(config);
        break;
      case 'warning':
        api.warning(config);
        break;
      case 'info':
        api.info(config);
        break;
    }
  };

  /**
   * Extract notification from backend response and display it
   * Handles both new format (with notification object) and legacy format
   */
  const showFromResponse = (responseData: unknown) => {
    // If this is an AxiosError-like object, unwrap its response.data first
    if (
      responseData &&
      typeof responseData === 'object' &&
      'response' in responseData &&
      (responseData as { response?: { data?: unknown; status?: number } }).response
    ) {
      const axiosResp = (responseData as { response?: { data?: unknown; status?: number } }).response;
      const data = axiosResp?.data;
      if (data && typeof data === 'object') {
        // Preserve status for legacy handling
        if (axiosResp?.status) {
          (data as { status?: number }).status = axiosResp.status;
        }
        return showFromResponse(data);
      }
    }

    // If already NotificationMetadata, use directly (supports frontend constants)
    if (
      responseData &&
      typeof responseData === 'object' &&
      'type' in responseData &&
      'heading' in responseData &&
      'message' in responseData
    ) {
      const notif = responseData as NotificationMetadata;
      showNotification(notif.type, notif.heading, notif.message);
      return;
    }

    if (!responseData || typeof responseData !== 'object') {
      // Fallback for unexpected errors
      showNotification('error', 'Oops', 'Something went wrong!');
      return;
    }

    const res = responseData as BackendResponseWithNotification;

    // New format: notification object exists
    if (res.notification && typeof res.notification === 'object') {
      const notification = res.notification as NotificationMetadata;
      if (
        notification.type &&
        notification.heading &&
        notification.message
      ) {
        showNotification(
          notification.type,
          notification.heading,
          notification.message
        );
        return;
      }
    }

    // Legacy format: check for message/error fields and infer notification
    // Handle both explicit success: false and responses with just message/error fields
    if (res.success === false || res.message || res.error) {
      const notification = inferNotificationFromLegacyResponse(res);
      showNotification(notification.type, notification.heading, notification.message);
      return;
    }

    // Fallback for unexpected format
    showNotification('error', 'Oops', 'Something went wrong!');
  };

  const notificationMethods: NotificationContextType = {
    show: showFromResponse,
  };

  return (
    <NotificationContext.Provider value={notificationMethods}>
      {contextHolder}
      {children}
    </NotificationContext.Provider>
  );
};

// Export the context for the hook
export { NotificationContext };

export default NotificationProvider;
