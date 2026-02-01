import { useEffect } from 'react';
import { useUploadsData } from './useUploadsData';
import { DEFAULT_COLUMN_FIELDS, type ViewType } from './types';

interface UseColumnManagementProps {
  currentUploadId: string | null;
  availableColumns: string[];
  setSelectedColumns: (columns: string[]) => void;
  selectedColumns: string[];
  viewType?: ViewType; // Optional view type, defaults to 'single'
}

export const useColumnManagement = ({
  currentUploadId,
  availableColumns,
  setSelectedColumns,
  selectedColumns,
  viewType = 'single',
}: UseColumnManagementProps) => {
  const { uploadsData } = useUploadsData();

  // Sync selectedColumns when uploadsData changes in shared context (real-time updates)
  useEffect(() => {
    if (currentUploadId && availableColumns.length > 0) {
      const matchingUpload = uploadsData.find((upload) => upload._id === currentUploadId);
      // Use appropriate field based on viewType
      const savedColumns = viewType === 'single' 
        ? matchingUpload?.singleSKUSelectedColumns
        : matchingUpload?.multipleSKUSelectedColumns;
      
      if (savedColumns && savedColumns.length > 0) {
        const validSavedView = availableColumns.filter((col: string) =>
          savedColumns.includes(col)
        );
        if (validSavedView.length > 0) {
          // Only update if the columns are different (avoid infinite loops)
          const currentColumnsStr = [...selectedColumns].sort().join(',');
          const newColumnsStr = [...validSavedView].sort().join(',');
          if (currentColumnsStr !== newColumnsStr) {
            setSelectedColumns(validSavedView);
          }
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadsData, currentUploadId, availableColumns, viewType]);

  const getDefaultColumns = (standardizedHeaders: string[]): string[] => {
    return DEFAULT_COLUMN_FIELDS.filter(field =>
      standardizedHeaders.some((header: string) => header === field)
    );
  };

  const sortColumnsByOrder = (columns: string[], order: string[]): string[] => {
    return order.filter(col => columns.includes(col));
  };

  return {
    getDefaultColumns,
    sortColumnsByOrder,
  };
};
