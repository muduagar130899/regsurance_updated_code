import { useState } from 'react';
import axiosInstance from '../../../utils/axiosInstance';
import { useNotification } from '../../../components';
import { COLUMN_NOTIFICATIONS } from '../../../constants/notifications';
import { useUploadsData } from './useUploadsData';
import type { ViewType } from './types';

interface UseSaveSelectedViewProps {
  userID: number | undefined;
  currentUploadId: string | null;
  viewType: ViewType;
}

export const useSaveSelectedView = ({ userID, currentUploadId, viewType }: UseSaveSelectedViewProps) => {
  const [saving, setSaving] = useState(false);
  const { updateUploadView } = useUploadsData();
  const { show } = useNotification();

  const saveSelectedView = async (selectedColumns: string[]) => {
    if (selectedColumns.length === 0) {
      show(COLUMN_NOTIFICATIONS.NO_SELECTION_SAVE);
      return false;
    }

    if (!currentUploadId) {
      show(COLUMN_NOTIFICATIONS.SAVE_FAILED_NO_UPLOAD_ID);
      return false;
    }

    setSaving(true);
    try {
      const response = await axiosInstance.post(
        `/data/save-selected-view`,
        {
          userID,
          uploadId: currentUploadId,
          selectedColumns: selectedColumns,
          viewType: viewType
        },
        {
          withCredentials: true,
        }
      );
      
      if (response.data?.success) {
        // Update shared context with the appropriate view type
        updateUploadView(currentUploadId, selectedColumns, viewType);
        show(COLUMN_NOTIFICATIONS.COLUMNS_SAVED(selectedColumns.length, viewType));
        return true;
      } else {
        throw new Error(response.data?.error || 'Failed to save');
      }
    } catch {
      show(COLUMN_NOTIFICATIONS.SAVE_FAILED);
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { saving, saveSelectedView };
};
