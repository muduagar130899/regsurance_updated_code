import { Button, Card, Row, Col } from "antd";
import { DownloadOutlined, FilterOutlined } from "@ant-design/icons";
import React, { useState, useEffect, useRef } from "react";
import axiosInstance from "../../../utils/axiosInstance";
import { useSelector } from "react-redux";
import type { RootState } from "../../../redux/store";
import { useNotification } from "../../../components";
import { DOWNLOAD_NOTIFICATIONS, DATA_NOTIFICATIONS } from "../../../constants/notifications";
import { generateDownloadFullExtractExcel } from "./downloadFullExtractExcelGenerator";
import ColumnSelector from "../common/ColumnSelector";
import { useUploadsData } from "../common/useUploadsData";
import { DEFAULT_COLUMN_FIELDS } from "../common/types";
import type { SearchResponseData } from "../common/types";
import { useSaveSelectedView } from "../common/useSaveSelectedView";
import { mergeStandardHeadersWithAvailable, getMissingRequiredFields, getAllStandardHeaderDisplayNames } from "../common/standardHeaders";
import "../index.scss";

const DownloadFullExtract: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [availableColumns, setAvailableColumns] = useState<string[]>([]);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [defaultColumns, setDefaultColumns] = useState<string[]>([]);
  const [missingRequiredFields, setMissingRequiredFields] = useState<string[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [currentUploadId, setCurrentUploadId] = useState<string | null>(null);
  const [viewLocked, setViewLocked] = useState(false);
  const { uploadsData } = useUploadsData();
  const [allDataResponse, setAllDataResponse] = useState<SearchResponseData | null>(null);
  const user = useSelector((state: RootState) => state.user);
  const { show } = useNotification();
  const dataLoadedRef = useRef<boolean>(false);
  
  // Save selected view hook - use download-extract viewType
  const { saving, saveSelectedView } = useSaveSelectedView({
    userID: user?.id ?? undefined,
    currentUploadId,
    viewType: 'download-extract',
  });

  // Load latest upload and get all data on mount (only once)
  useEffect(() => {
    if (!user?.id || dataLoadedRef.current) return;

    const loadLatestUploadData = async () => {
      dataLoadedRef.current = true;
      setLoading(true);
      try {
        // Fetch all data from the latest upload
        const response = await axiosInstance.get(
          `/data/get-full-extract`,
          {
            withCredentials: true,
          }
        );

        if (!response.data?.success) {
          show(response.data);
          dataLoadedRef.current = false; // Reset on error so retry is possible
          return;
        }

        const results = response.data;
        
        if (results?.data?.[0]) {
          const uploadData = results.data[0];
          setCurrentUploadId(uploadData.uploadId);

          // Extract standardized headers from API
          const standardizedHeadersFromAPI = uploadData.headers?.standardizedHeaders || [];
          // Only include columns that were actually uploaded
          // This maintains the exact chronological order from backend definition
          const allAvailableColumns = mergeStandardHeadersWithAvailable(standardizedHeadersFromAPI);
          setAvailableColumns(allAvailableColumns);

          // Calculate missing required fields
          const missingFields = getMissingRequiredFields(standardizedHeadersFromAPI);
          setMissingRequiredFields(missingFields);

          // Define default columns
          const availableDefaultFields = DEFAULT_COLUMN_FIELDS.filter((field: string) => 
            allAvailableColumns.some((header: string) => header === field)
          );
          setDefaultColumns(availableDefaultFields);

          // Set the full data response
          setAllDataResponse(results);
        } else {
          show(DATA_NOTIFICATIONS.NO_DATA_AVAILABLE);
        }
      } catch (err) {
        if (err && typeof err === 'object' && 'response' in err) {
          const axiosError = err as { response?: { data?: unknown } };
          show(axiosError.response?.data);
        } else {
          show(null);
        }
        dataLoadedRef.current = false; // Reset on error so retry is possible
      } finally {
        setLoading(false);
      }
    };

    loadLatestUploadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Set default columns and check for saved view after data is loaded and uploadsData is available
  useEffect(() => {
    if (!currentUploadId || availableColumns.length === 0 || uploadsData.length === 0) return;

    // Check for saved view from uploadsData context
    const matchingUpload = uploadsData.find((upload) => upload._id === currentUploadId);
    const savedColumns = matchingUpload?.downloadExtractColumns;
    
    if (savedColumns && savedColumns.length > 0 && !viewLocked) {
      const validSavedColumns = availableColumns.filter((col: string) => 
        savedColumns.includes(col)
      );
      if (validSavedColumns.length > 0) {
        setSelectedColumns(validSavedColumns);
        setViewLocked(true);
        // Don't open modal if we have saved columns
        setFiltersOpen(false);
      } else {
        const sortedDefaults = availableColumns.filter((col: string) => defaultColumns.includes(col));
        setSelectedColumns(sortedDefaults);
        // Open modal if no valid saved columns
        setFiltersOpen(true);
      }
    } else if (!viewLocked && defaultColumns.length > 0) {
      const sortedDefaults = availableColumns.filter((col: string) => defaultColumns.includes(col));
      setSelectedColumns(sortedDefaults);
      // Open modal by default when no saved view exists
      setFiltersOpen(true);
    } else if (!viewLocked) {
      // No saved columns and no defaults - open modal
      setFiltersOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUploadId, availableColumns, uploadsData, defaultColumns]);


  const handleColumnSelection = (checkedValues: string[]) => {
    // Ensure default columns are always included
    const allSelected = [...new Set([...defaultColumns, ...checkedValues])];
    // Sort selected columns to match the order in availableColumns
    const sortedSelection = availableColumns.filter(col => allSelected.includes(col));
    setSelectedColumns(sortedSelection);
  };

  const handleSaveSelectedColumns = async () => {
    const saved = await saveSelectedView(selectedColumns);
    if (saved) {
      setViewLocked(true);
      setFiltersOpen(false);
      // After saving, download button will be enabled (selectedColumns.length > 0)
    }
  };

  const handleDownloadExcel = async () => {
    if (selectedColumns.length === 0) {
      show(DOWNLOAD_NOTIFICATIONS.NO_SELECTION);
      return;
    }

    if (!allDataResponse) {
      show(DOWNLOAD_NOTIFICATIONS.NO_DATA_DOWNLOAD);
      return;
    }

    setDownloading(true);
    try {
      await generateDownloadFullExtractExcel({
        searchResponseData: allDataResponse,
        selectedColumns
      });
      
      show(DOWNLOAD_NOTIFICATIONS.DOWNLOAD_COMPLETE);
    } catch {
      show(DOWNLOAD_NOTIFICATIONS.DOWNLOAD_FAILED);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="crm-search-download-file">
      <Card className="crm-search-download-file__card">
        <Row gutter={[0, 16]}>
          <Col span={24}>
            <Row gutter={[0, 16]} className="crm-search-download-file__search-container">
              <Col span={24}>
                <p className="crm-search-download-file__search-title">
                  Download Full Extract - Select fields and download all data
                </p>
              </Col>
              {availableColumns.length > 0 && (
                <Col span={24}>
                  <Row gutter={[16, 0]}>
                    <Col>
                      <Button 
                        type="primary" 
                        size="large" 
                        icon={<FilterOutlined />}
                        onClick={() => setFiltersOpen(true)}
                        loading={loading}
                      >
                        Choose Fields
                      </Button>
                    </Col>
                    <Col>
                      <Button
                        type="primary"
                        icon={<DownloadOutlined />}
                        onClick={handleDownloadExcel}
                        loading={downloading}
                        disabled={selectedColumns.length === 0 || loading || !viewLocked}
                        size="large"
                        className="crm-search-download-file__save-columns-button"
                      >
                        Download Excel Sheet
                      </Button>
                    </Col>
                  </Row>
                </Col>
              )}
              {loading && availableColumns.length === 0 && (
                <Col span={24}>
                  <p>Loading upload data...</p>
                </Col>
              )}
              {!loading && availableColumns.length === 0 && uploadsData.length === 0 && (
                <Col span={24}>
                  <p className="crm-search-download-file__no-skus-message-text">
                    No uploads are available for your account.
                  </p>
                </Col>
              )}
            </Row>
          </Col>
        </Row>
      </Card>
      <ColumnSelector
        open={filtersOpen}
        onCancel={() => setFiltersOpen(false)}
        onSave={handleSaveSelectedColumns}
        saving={saving}
        availableColumns={availableColumns}
        selectedColumns={selectedColumns}
        defaultColumns={defaultColumns}
        onColumnChange={handleColumnSelection}
        missingRequiredFields={missingRequiredFields}
        allStandardHeaders={getAllStandardHeaderDisplayNames()}
      />
    </div>
  );
};

export default DownloadFullExtract;
