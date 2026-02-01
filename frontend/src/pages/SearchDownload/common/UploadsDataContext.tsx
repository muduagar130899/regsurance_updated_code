import React, { useState, useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import { UploadsDataContext, type UploadData } from "./UploadsDataContext";
import type { ViewType } from "./types";

export const UploadsDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [uploadsData, setUploadsData] = useState<UploadData[]>([]);
  const [allSKUs, setAllSKUs] = useState<string[]>([]);

  const updateUploadView = useCallback((uploadId: string, selectedView: string[], viewType: ViewType) => {
    setUploadsData(prevUploads => {
      // Always create a new array to ensure React detects the change
      const updated = prevUploads.map(upload => {
        if (upload._id === uploadId) {
          // Create new object reference even if values are the same
          const update: Partial<UploadData> = { ...upload };
          if (viewType === 'single') {
            update.singleSKUSelectedColumns = [...selectedView];
          } else if (viewType === 'multiple') {
            update.multipleSKUSelectedColumns = [...selectedView];
          } else if (viewType === 'download-extract') {
            update.downloadExtractColumns = [...selectedView];
          }
          return update as UploadData;
        }
        return upload;
      });
      return updated;
    });
  }, []);

  // Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({
    uploadsData,
    setUploadsData,
    updateUploadView,
    allSKUs,
    setAllSKUs
  }), [uploadsData, updateUploadView, allSKUs]);

  return (
    <UploadsDataContext.Provider value={contextValue}>
      {children}
    </UploadsDataContext.Provider>
  );
};
