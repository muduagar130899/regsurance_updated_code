import { InboxOutlined, UploadOutlined, DeleteOutlined, InfoCircleOutlined, FilterOutlined, DownloadOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Upload, Typography, Card, Modal, Row, Col, Table, Space, Input, Divider } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useState, useEffect, Fragment, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { useNotification } from "../../../components";
import { SEARCH_NOTIFICATIONS, DOWNLOAD_NOTIFICATIONS, UPLOAD_NOTIFICATIONS, VALIDATION_NOTIFICATIONS } from "../../../constants/notifications";
import { useSelector } from "react-redux";
import type { RootState } from "../../../redux/store";
import axiosInstance from "../../../utils/axiosInstance";
import * as XLSX from "xlsx";
import ColumnSelector from "../common/ColumnSelector";
import { useUploadsData } from "../common/useUploadsData";
import { DEFAULT_COLUMN_FIELDS } from "../common/types";
import type { MultipleSearchResponse } from "../common/types";
import { useSaveSelectedView } from "../common/useSaveSelectedView";
import { mergeStandardHeadersWithAvailable, getMissingRequiredFields, getAllStandardHeaderDisplayNames } from "../common/standardHeaders";
import { getFieldNameFromRefinedName } from '@common-library';
import { generateMultipleSKUExcel } from "./multipleSKUExcelGenerator";
import "../index.scss";

const { Dragger } = Upload;
const { Title } = Typography;

// SKU regex pattern from dictionaryMapping.ts - keep only numerics
const SKU_REGEX_PATTERN = /[^0-9]/g;

const MultipleSKU: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [searchResults, setSearchResults] = useState<MultipleSearchResponse | null>(null);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [availableColumns, setAvailableColumns] = useState<string[]>([]);
  const [defaultColumns, setDefaultColumns] = useState<string[]>([]);
  const [missingRequiredFields, setMissingRequiredFields] = useState<string[]>([]);
  const [displayedRows, setDisplayedRows] = useState(10); // Initial rows to show
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [currentUploadId, setCurrentUploadId] = useState<string | null>(null);
  const [tempSelectedColumns, setTempSelectedColumns] = useState<string[]>([]); // For cancel functionality
  const [foundModalOpen, setFoundModalOpen] = useState(false);
  const [notFoundModalOpen, setNotFoundModalOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [manualSkuInput, setManualSkuInput] = useState<string>("");
  const [searching, setSearching] = useState(false);
  const { uploadsData } = useUploadsData();
  const user = useSelector((state: RootState) => state.user);
  const { show } = useNotification();
  const location = useLocation();

  // Helper function to trigger manual search with SKUs
  const handleManualSearchWithSKUs = useCallback(async (uniqueSKUs: string[], fromRecentSearches: boolean = false) => {
    if (!user?.id) {
      show(SEARCH_NOTIFICATIONS.AUTHENTICATION_ERROR_SEARCH);
      return;
    }

    setSearching(true);
    try {
      const requestBody: { userID: number; skus: string[]; from?: string } = {
        userID: user.id,
        skus: uniqueSKUs
      };
      
      // Add from parameter if coming from recent searches
      if (fromRecentSearches) {
        requestBody.from = 'recent-searches';
      }
      
      const response = await axiosInstance.post(
        `/data/filterItem`,
        requestBody,
        {
          withCredentials: true,
        }
      );

      const results: MultipleSearchResponse = response.data;
      const foundCount = results?.summary?.found ?? 0;
      // Surface backend notification only when we actually found results
      if (foundCount > 0) {
        show(response.data);
      }
      setSearchResults(results);

      // Reset displayed rows when new search is performed
      setDisplayedRows(10);

      // Get multipleSKUSelectedColumns from uploads data if available
      let savedView: string[] | null = null;
      if (results.data.length > 0 && results.data[0].uploadId) {
        const matchingUpload = uploadsData.find((upload) => upload._id === results.data[0].uploadId);
        if (matchingUpload?.multipleSKUSelectedColumns && matchingUpload.multipleSKUSelectedColumns.length > 0) {
          savedView = matchingUpload.multipleSKUSelectedColumns;
        }
      }

      // Get standardized headers from first result
      const standardizedHeadersFromAPI = results.data.length > 0 
        ? results.data[0].headers?.standardizedHeaders || []
        : [];
      
      // Only include columns that were actually uploaded
      const allAvailableColumns = mergeStandardHeadersWithAvailable(standardizedHeadersFromAPI);
      setAvailableColumns(allAvailableColumns);

      // Calculate missing required fields
      const missingFields = getMissingRequiredFields(standardizedHeadersFromAPI);
      setMissingRequiredFields(missingFields);

      // Define default columns that should be auto-selected
      const availableDefaultFields = DEFAULT_COLUMN_FIELDS.filter((field: string) => 
        allAvailableColumns.some((header: string) => header === field)
      );
      setDefaultColumns(availableDefaultFields);

      // Set current upload ID for saving view
      if (results.data.length > 0 && results.data[0].uploadId) {
        setCurrentUploadId(results.data[0].uploadId);
      }

      // Only proceed with column selection if results were found
      if (results.summary.found > 0) {
        // Use savedView if available, otherwise use defaults
        // New columns (not in saved view) will appear unchecked by default
        if (savedView && savedView.length > 0) {
          // Only include columns that exist in allAvailableColumns (backward compatibility)
          const validSavedView = allAvailableColumns.filter((col: string) => savedView.includes(col));
          if (validSavedView.length > 0) {
            // Keep saved columns as-is (new columns not in saved view will be unchecked)
            setSelectedColumns(validSavedView);
            // Don't show modal if we have a valid saved view
            // Backend notification already shown via show(response.data) above
          } else {
            const sortedDefaults = allAvailableColumns.filter((col: string) => availableDefaultFields.includes(col));
            setSelectedColumns(sortedDefaults.length > 0 ? sortedDefaults : allAvailableColumns);
            // Only show modal if not coming from recent searches
            if (!fromRecentSearches) {
              setFiltersOpen(true);
            }
            // Backend notification already shown via show(response.data) above
          }
        } else {
          const sortedDefaults = allAvailableColumns.filter((col: string) => availableDefaultFields.includes(col));
          setSelectedColumns(sortedDefaults.length > 0 ? sortedDefaults : allAvailableColumns);
          // Only show modal if not coming from recent searches
          if (!fromRecentSearches) {
            setFiltersOpen(true);
          }
          // Backend notification already shown via show(response.data) above
        }
      } else {
        // No results found - don't open column selector modal
        // Show notification once (queryProcessedRef prevents duplicates)
        show(SEARCH_NOTIFICATIONS.NO_RESULTS_MULTIPLE(uniqueSKUs.length));
      }
      
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
        } else {
        show(null);
      }
    } finally {
      setSearching(false);
    }
  }, [user?.id, uploadsData, setAvailableColumns, setDefaultColumns, setCurrentUploadId, setSelectedColumns, setFiltersOpen, setSearchResults, setDisplayedRows, show]);
  
  // Track if we've already processed the query parameter to prevent duplicate searches
  const queryProcessedRef = React.useRef<string>('');

  // Handle query parameter for search string
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const searchString = searchParams.get('string');
    const fromRecentSearches = searchParams.get('from') === 'recent-searches';
    
    if (!searchString) return;
    
    // Clean and check if it's actually multiple SKUs (not just trailing comma)
    const cleanedString = searchString.trim().replace(/,$/, ''); // Remove trailing comma
    const skuList = cleanedString.split(',').map(s => s.trim()).filter(s => s.length > 0);
    
    // Only process if it's a multiple SKU (more than one SKU after cleaning) - skip if single SKU
    if (skuList.length <= 1) {
      return; // This is a single SKU search, skip processing in MultipleSKU component
    }
    
    // Create a unique key for this search to prevent duplicate processing
    const searchKey = `${cleanedString}-${fromRecentSearches}`;
    
    if (cleanedString && user?.id && queryProcessedRef.current !== searchKey) {
      // Mark this query as processed
      queryProcessedRef.current = searchKey;
      
      // Apply regex pattern: keep only numeric characters
      const extractedSKUs = skuList
        .map(sku => sku.replace(SKU_REGEX_PATTERN, ""))
        .filter(sku => sku.length > 0);

      if (extractedSKUs.length > 0) {
        // Remove duplicates
        const uniqueSKUs = [...new Set(extractedSKUs)];
        // Set manual input and trigger search (use cleaned string without trailing comma)
        setManualSkuInput(cleanedString);
        handleManualSearchWithSKUs(uniqueSKUs, fromRecentSearches);
      }
    }
  }, [location.search, user?.id, handleManualSearchWithSKUs]);
  
  // Save selected view hook
  const { saving, saveSelectedView } = useSaveSelectedView({
    userID: user?.id ?? undefined,
    currentUploadId,
    viewType: 'multiple',
  });
  
  // Sync selectedColumns when uploadsData changes in shared context (real-time updates)
  useEffect(() => {
    if (currentUploadId && searchResults && searchResults.data.length > 0) {
      const matchingUpload = uploadsData.find((upload) => upload._id === currentUploadId);
      const savedColumns = matchingUpload?.multipleSKUSelectedColumns;
      if (savedColumns && savedColumns.length > 0) {
        const standardizedHeadersFromAPI = searchResults.data[0]?.headers?.standardizedHeaders || [];
        const allAvailableColumns = mergeStandardHeadersWithAvailable(standardizedHeadersFromAPI);
        const validSavedView = allAvailableColumns.filter((col: string) => 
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
  }, [uploadsData, currentUploadId, searchResults]);

  const handleRemoveFile = () => {
    Modal.confirm({
      title: "Remove Selected File",
      content: "Are you sure you want to remove the selected file?",
      okText: "Yes, Remove",
      cancelText: "Cancel",
      okType: "danger",
      onOk() {
        setSelectedFile(null);
        // Reset search results if data is present
        if (searchResults) {
          setSearchResults(null);
          setSelectedColumns([]);
          setAvailableColumns([]);
          setDefaultColumns([]);
          setMissingRequiredFields([]);
          setDisplayedRows(10);
          setCurrentUploadId(null);
        }
        show(UPLOAD_NOTIFICATIONS.FILE_REMOVED);
      },
    });
  };

  const processExcelFile = async (file: File) => {
    setProcessing(true);
    try {
      // Read the Excel file
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array" });
      
      // Get the first sheet
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      
      // Convert to JSON array
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
      
      if (!jsonData || jsonData.length === 0) {
        show(UPLOAD_NOTIFICATIONS.INVALID_FILE);
        return;
      }
      
      // First row is headers (ignore it)
      // First column contains SKUs
      const skuRows = jsonData.slice(1) as Array<Array<string | number | boolean | null | undefined>>;
      
      // Extract SKUs from first column and apply regex (keep only numerics)
      const extractedSKUs: string[] = [];
      
      skuRows.forEach((row) => {
        if (row && row.length > 0) {
          const rawSKU = String(row[0] || "").trim();
          if (rawSKU) {
            // Apply regex pattern: keep only numeric characters
            const processedSKU = rawSKU.replace(SKU_REGEX_PATTERN, "");
            if (processedSKU) {
              extractedSKUs.push(processedSKU);
            }
          }
        }
      });
      
      if (extractedSKUs.length === 0) {
        show(UPLOAD_NOTIFICATIONS.NO_SKUS_FOUND);
        return;
      }
      
      // Remove duplicates - keep only unique SKUs
      const uniqueSKUs = [...new Set(extractedSKUs)];
      
      // Call API to search for all SKUs
      if (!user?.id) {
        show(SEARCH_NOTIFICATIONS.AUTHENTICATION_ERROR_SEARCH);
        return;
      }
      
      const response = await axiosInstance.post(
        `/data/filterItem`,
        {
          userID: user.id,
          skus: uniqueSKUs
        },
        {
          withCredentials: true,
        }
      );
      
      const results: MultipleSearchResponse = response.data;
      setSearchResults(results);
      
      // Reset displayed rows when new search is performed
      setDisplayedRows(10);
      
      // Get multipleSKUSelectedColumns from uploads data if available
      // Use the first upload's multipleSKUSelectedColumns as reference
      let savedView: string[] | null = null;
      if (results.data.length > 0 && results.data[0].uploadId) {
        const matchingUpload = uploadsData.find((upload) => upload._id === results.data[0].uploadId);
        if (matchingUpload?.multipleSKUSelectedColumns && matchingUpload.multipleSKUSelectedColumns.length > 0) {
          savedView = matchingUpload.multipleSKUSelectedColumns;
        }
      }
      
      // Get standardized headers from first result
      const standardizedHeadersFromAPI = results.data.length > 0 
        ? results.data[0].headers?.standardizedHeaders || []
        : [];
      
      // Merge with all standard headers to ensure all are available, even if not in uploaded data
      const allAvailableColumns = mergeStandardHeadersWithAvailable(standardizedHeadersFromAPI);
      setAvailableColumns(allAvailableColumns);
      
      // Define default columns that should be auto-selected
      const availableDefaultFields = DEFAULT_COLUMN_FIELDS.filter((field: string) => 
        allAvailableColumns.some((header: string) => header === field)
      );
      setDefaultColumns(availableDefaultFields);
      
      // Set current upload ID for saving view
      if (results.data.length > 0 && results.data[0].uploadId) {
        setCurrentUploadId(results.data[0].uploadId);
      }
      
      // Only proceed with column selection if results were found
      if (results.summary.found > 0) {
        // Use savedView if available, otherwise use defaults
        // New columns (not in saved view) will appear unchecked by default
        if (savedView && savedView.length > 0) {
          // Only include columns that exist in allAvailableColumns (backward compatibility)
          const validSavedView = allAvailableColumns.filter((col: string) => savedView.includes(col));
          if (validSavedView.length > 0) {
            // Keep saved columns as-is (new columns not in saved view will be unchecked)
            setSelectedColumns(validSavedView);
            // Don't show modal if we have a valid saved view
          } else {
            // Saved view exists but is invalid, use defaults and show modal
            const sortedDefaults = allAvailableColumns.filter((col: string) => availableDefaultFields.includes(col));
            setSelectedColumns(sortedDefaults.length > 0 ? sortedDefaults : allAvailableColumns);
            setFiltersOpen(true);
          }
        } else {
          // No saved view, use defaults and show modal
          const sortedDefaults = allAvailableColumns.filter((col: string) => availableDefaultFields.includes(col));
          setSelectedColumns(sortedDefaults.length > 0 ? sortedDefaults : allAvailableColumns);
          setFiltersOpen(true);
        }
        // Backend notification already shown via show(response.data) above
      } else {
        // No results found - don't open column selector modal
        // Backend notification already shown via show(response.data) above
      }
      
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
        } else {
        show(null);
      }
    } finally {
      setProcessing(false);
    }
  };

  // Handle manual SKU search
  const handleManualSearch = async () => {
    if (!user?.id) {
      show(SEARCH_NOTIFICATIONS.AUTHENTICATION_ERROR_SEARCH);
      return;
    }

    if (!manualSkuInput || !manualSkuInput.trim()) {
      show(VALIDATION_NOTIFICATIONS.INPUT_REQUIRED);
      return;
    }

    setSearching(true);
    try {
      // Parse comma-separated SKUs
      const inputSKUs = manualSkuInput
        .split(',')
        .map(sku => sku.trim())
        .filter(sku => sku.length > 0);

      if (inputSKUs.length === 0) {
        show(VALIDATION_NOTIFICATIONS.INVALID_INPUT);
        return;
      }

      // Apply regex pattern: keep only numeric characters
      const extractedSKUs = inputSKUs
        .map(sku => sku.replace(SKU_REGEX_PATTERN, ""))
        .filter(sku => sku.length > 0);

      if (extractedSKUs.length === 0) {
        show(VALIDATION_NOTIFICATIONS.NO_VALID_SKUS);
        return;
      }

      // Remove duplicates
      const uniqueSKUs = [...new Set(extractedSKUs)];

      // Call API to search for all SKUs
      const response = await axiosInstance.post(
        `/data/filterItem`,
        {
          userID: user.id,
          skus: uniqueSKUs
        },
        {
          withCredentials: true,
        }
      );

      const results: MultipleSearchResponse = response.data;
      const foundCount = results?.summary?.found ?? 0;
      // Surface backend notification only when we actually found results
      if (foundCount > 0) {
        show(response.data);
      }
      setSearchResults(results);

      // Reset displayed rows when new search is performed
      setDisplayedRows(10);

      // Get multipleSKUSelectedColumns from uploads data if available
      let savedView: string[] | null = null;
      if (results.data.length > 0 && results.data[0].uploadId) {
        const matchingUpload = uploadsData.find((upload) => upload._id === results.data[0].uploadId);
        if (matchingUpload?.multipleSKUSelectedColumns && matchingUpload.multipleSKUSelectedColumns.length > 0) {
          savedView = matchingUpload.multipleSKUSelectedColumns;
        }
      }

      // Get standardized headers from first result
      const standardizedHeadersFromAPI = results.data.length > 0 
        ? results.data[0].headers?.standardizedHeaders || []
        : [];

      // Only include columns that were actually uploaded
      const allAvailableColumns = mergeStandardHeadersWithAvailable(standardizedHeadersFromAPI);
      setAvailableColumns(allAvailableColumns);

      // Calculate missing required fields
      const missingFields = getMissingRequiredFields(standardizedHeadersFromAPI);
      setMissingRequiredFields(missingFields);

      // Define default columns that should be auto-selected
      const availableDefaultFields = DEFAULT_COLUMN_FIELDS.filter((field: string) => 
        allAvailableColumns.some((header: string) => header === field)
      );
      setDefaultColumns(availableDefaultFields);

      // Set current upload ID for saving view
      if (results.data.length > 0 && results.data[0].uploadId) {
        setCurrentUploadId(results.data[0].uploadId);
      }

      // Only proceed with column selection if results were found
      if (results.summary.found > 0) {
        // Use savedView if available, otherwise use defaults
        // New columns (not in saved view) will appear unchecked by default
        if (savedView && savedView.length > 0) {
          // Only include columns that exist in allAvailableColumns (backward compatibility)
          const validSavedView = allAvailableColumns.filter((col: string) => savedView.includes(col));
          if (validSavedView.length > 0) {
            // Keep saved columns as-is (new columns not in saved view will be unchecked)
            setSelectedColumns(validSavedView);
          } else {
            const sortedDefaults = allAvailableColumns.filter((col: string) => availableDefaultFields.includes(col));
            setSelectedColumns(sortedDefaults.length > 0 ? sortedDefaults : allAvailableColumns);
            setFiltersOpen(true);
          }
        } else {
          const sortedDefaults = allAvailableColumns.filter((col: string) => availableDefaultFields.includes(col));
          setSelectedColumns(sortedDefaults.length > 0 ? sortedDefaults : allAvailableColumns);
          setFiltersOpen(true);
        }
        
        // Backend notification already shown via show(response.data) above
      } else {
        // No results found - don't open column selector modal
        show(SEARCH_NOTIFICATIONS.NO_RESULTS_MULTIPLE(uniqueSKUs.length));
      }
      
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
        } else {
        show(null);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      show(UPLOAD_NOTIFICATIONS.NO_FILE);
      return;
    }

    await processExcelFile(selectedFile);
  };

  const handleShowMore = () => {
    setDisplayedRows(prev => prev + 30);
  };

  const handleColumnSelection = (checkedValues: string[]) => {
    // Sort selected columns to match the order in availableColumns
    const sortedColumns = availableColumns.filter(col => checkedValues.includes(col));
    setTempSelectedColumns(sortedColumns);
  };

  const handleOpenFilters = () => {
    // Store current selection when opening modal
    setTempSelectedColumns(selectedColumns);
    setFiltersOpen(true);
  };

  const handleCancelFilters = () => {
    // Revert to original selection on cancel
    setTempSelectedColumns(selectedColumns);
    setFiltersOpen(false);
  };

  const handleSaveSelectedColumns = async () => {
    const saved = await saveSelectedView(tempSelectedColumns);
    if (saved) {
      // Apply temp columns to actual selection (already sorted by handleColumnSelection)
      setSelectedColumns(tempSelectedColumns);
      setFiltersOpen(false);
    }
  };

  const handleDownloadExcel = async () => {
    if (selectedColumns.length === 0) {
      show(DOWNLOAD_NOTIFICATIONS.NO_SELECTION);
      return;
    }

    // Check if there's actual data
    const hasData = searchResults?.data?.some((result: MultipleSearchResponse['data'][0]) => 
      result.matchingRows && result.matchingRows.length > 0
    ) || false;

    if (!hasData) {
      show(DOWNLOAD_NOTIFICATIONS.NO_DATA_DOWNLOAD);
      return;
    }

    setDownloading(true);
    try {
      await generateMultipleSKUExcel({
        searchResults,
        selectedColumns
      });

    } catch {
      show(DOWNLOAD_NOTIFICATIONS.DOWNLOAD_FAILED);
    } finally {
      setDownloading(false);
    }
  };

  // Build table columns and data source from search results
  const buildTableData = () => {
    if (!searchResults || searchResults.data.length === 0 || selectedColumns.length === 0) {
      return { columns: [], dataSource: [] };
    }

    // Flatten all rows from all SKUs
    const allRows: Array<Record<string, string | number>> = [];
    
    searchResults.data.forEach((result: MultipleSearchResponse['data'][0]) => {
      const structuredMapping = result.headers?.structuredMapping || {};
      
      result.matchingRows.forEach((row: { rowIndex: number; data: Record<string, string> }) => {
        const rowData: Record<string, string | number> = {
          key: `${result.sku}-${row.rowIndex}`,
          sku: result.sku,
        };
        
        // Add data for each selected column
        selectedColumns.forEach((columnName) => {
          // Convert display name to backend field name (e.g., "Component ID" -> "component_id")
          const backendFieldName = getFieldNameFromRefinedName(columnName);
          let dataKey: string | undefined;
          
          if (backendFieldName && structuredMapping[backendFieldName]) {
            // Use backend field name directly
            dataKey = backendFieldName;
          } else {
            // Fallback: try case-insensitive match with refined value
            const normalizedColumnName = columnName.toLowerCase().trim();
            dataKey = Object.keys(structuredMapping).find(
              key => structuredMapping[key]?.refined?.toLowerCase().trim() === normalizedColumnName
            );
          }
          
          if (dataKey && row.data[dataKey] !== undefined) {
            rowData[columnName] = String(row.data[dataKey] || '-');
          } else {
            rowData[columnName] = '-';
          }
        });
        
        allRows.push(rowData);
      });
    });

    // Build columns
    const columns: ColumnsType = [
      ...selectedColumns.map((col) => ({
        title: col,
        dataIndex: col,
        key: col,
        width: 150,
      })),
    ];

    return { columns, dataSource: allRows };
  };

  return (
    <div className="crm-search-download-file">
      <Card className="crm-search-download-file__card">
        <Row gutter={[24, 16]}>
          
          {/* File Upload Section */}
          <Col span={11}>
            <Row gutter={[0, 16]}>
              <Col span={24}>
                <Dragger
                  beforeUpload={(file, fileList) => {
                    // Disable if manual search is in progress
                    if (searching) {
                      show(SEARCH_NOTIFICATIONS.SEARCH_IN_PROGRESS);
                      return Upload.LIST_IGNORE;
                    }

                    // Check if more than one file is being uploaded
                    if (fileList.length > 1) {
                      show(UPLOAD_NOTIFICATIONS.MULTIPLE_FILES);
                      return Upload.LIST_IGNORE;
                    }

                    // Validate file type
                    const fileExtension = file.name.split('.').pop()?.toLowerCase();
                    if (fileExtension !== "xlsx" && fileExtension !== "xls") {
                      show(UPLOAD_NOTIFICATIONS.INVALID_FILE_TYPE);
                      return Upload.LIST_IGNORE;
                    }

                    // Clear any previously selected file
                    setSelectedFile(null);
                    setSelectedFile(file);
                    return false; // Prevent automatic upload
                  }}
                  showUploadList={false}
                  accept=".xlsx,.xls"
                  multiple={false}
                  maxCount={1}
                  disabled={searching}
                >
                  <p className="ant-upload-drag-icon">
                    {/* <InboxOutlined /> */}
                    <UploadOutlined />

                  </p>
                  <p className="ant-upload-text">Click or drag Excel file to this area to upload</p>
                  <p className="ant-upload-hint">
                    Single Excel file (.xlsx, .xls) only | First column should contain SKUs | First row will be ignored (headers)
                  </p>
                </Dragger>
              </Col>
              {selectedFile && (
                <Col span={24}>
                  <Card className="crm-search-download-file__file-info crm-search-download-file__file-info-card">
                    <Row gutter={[16, 0]} justify="space-between" align="middle">
                      <Col>
                        <p className="crm-search-download-file__file-name">
                          Selected file: {selectedFile.name}
                        </p>
                        <p className="crm-search-download-file__file-size">
                          Size: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </Col>
                      <Col>
                        <Button
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={handleRemoveFile}
                          size="large"
                          className="crm-search-download-file__remove-button"
                          disabled={processing || searching}
                        >
                        </Button>
                      </Col>
                    </Row>
                  </Card>
                </Col>
              )}

              <Col span={24}>
                <Row justify="end">
                  <Col>
                    <Button
                      type="primary"
                      icon={<UploadOutlined />}
                      onClick={handleUpload}
                      loading={processing}
                      disabled={!selectedFile || searching}
                      size="large"
                    >
                      {processing ? "Processing..." : "Upload"}
                    </Button>
                  </Col>
                </Row>
              </Col>

            </Row>
          </Col>


          {/* Divider with OR */}
          <Col span={2} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Divider type="vertical" style={{ height: '100%', borderColor: '#e5e7eb', margin: 0 }}>
              <span style={{ backgroundColor: '#fff', padding: '0 8px' }}>OR</span>
            </Divider>
          </Col>

          {/* Manual SKU Search Input */}
          <Col span={11}>
            <Row gutter={[0, 16]}>
              <Col span={24}>
                <Title className="crm-search-download-file__search-title" level={4}>
                  Search by SKU
                </Title>
              </Col>
              
              <Col span={24}>
                <Space.Compact style={{ width: '100%' }}>
                  <Input
                    placeholder="Enter SKUs separated by commas (e.g., 001, 002, 003)"
                    value={manualSkuInput}  //-------------------------------------------------------------
                    onChange={(e) => {
                      // Only allow numeric characters and commas
                      const filteredValue = e.target.value.replace(/[^a-zA-Z0-9,]/g, '');
                      setManualSkuInput(filteredValue);
                    }}
                    onPressEnter={handleManualSearch}
                    disabled={searching || processing}
                    size="large"
                    className="crm-search-download-file__search-input-container"
                  />
                  <Button
                    type="primary"
                    className="crm-search-download-file__search-button"
                    icon={<SearchOutlined />}
                    onClick={handleManualSearch}
                    loading={searching}
                    disabled={!manualSkuInput || !manualSkuInput.trim() || processing}
                    size="large"
                  >
                  </Button>
                </Space.Compact>
              </Col>

            </Row>
          </Col>
        </Row>
      </Card>
      
      {searchResults && (
        <Card className="crm-search-download-file__results-card">
          <Title className="crm-search-download-file__main-title" level={3}>
            Search Summary
          </Title>
          <Col span={24} className="crm-search-download-file__summary-section">
            {(() => {
              const summaryColumns: ColumnsType = [
                {
                  title: 'Total SKUs',
                  dataIndex: 'total',
                  key: 'total',
                  className: 'crm-search-download-file__summary-value',
                },
                {
                  title: 'Found',
                  dataIndex: 'found',
                  key: 'found',
                  className: 'crm-search-download-file__summary-value',
                  render: (value: string) => {
                    const count = parseInt(value, 10);
                    return (
                      <Space>
                        <span>{value}</span>
                        {count > 0 && (
                          <InfoCircleOutlined
                            onClick={() => setFoundModalOpen(true)}
                            style={{ cursor: 'pointer', color: '#1890ff' }}
                          />
                        )}
                      </Space>
                    );
                  },
                },
                {
                  title: 'Not Found',
                  dataIndex: 'notFound',
                  key: 'notFound',
                  className: 'crm-search-download-file__summary-value',
                  render: (value: string) => {
                    const count = parseInt(value, 10);
                    return (
                      <Space>
                        <span>{value}</span>
                        {count > 0 && (
                          <InfoCircleOutlined
                            onClick={() => setNotFoundModalOpen(true)}
                            style={{ cursor: 'pointer', color: '#1890ff' }}
                          />
                        )}
                      </Space>
                    );
                  },
                },
              ];

              const summaryDataSource = [
                {
                  key: 'summary-row',
                  total: searchResults.summary.total.toString(),
                  found: searchResults.summary.found.toString(),
                  notFound: searchResults.summary.notFound.toString(),
                },
              ];

              return (
                <Table
                  columns={summaryColumns}
                  dataSource={summaryDataSource}
                  pagination={false}
                  scroll={{ x: 'max-content' }}
                  className="crm-search-download-file__summary-table"
                  bordered
                />
              );
            })()}
          </Col>
        </Card>
      )}

      <Modal
        title={`SKUs Found (${searchResults?.summary.found || 0})`}
        open={foundModalOpen}
        onCancel={() => setFoundModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setFoundModalOpen(false)}>
            Close
          </Button>,
        ]}
        width={600}
      >
        <div className="crm-search-download-file__modal-content">
          <p>
            {searchResults?.data.map((r: MultipleSearchResponse['data'][0]) => r.sku).join(", ") || "No SKUs found"}
          </p>
        </div>
      </Modal>

      <Modal
        title={`SKUs Not Found (${searchResults?.summary.notFound || 0})`}
        open={notFoundModalOpen}
        onCancel={() => setNotFoundModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setNotFoundModalOpen(false)}>
            Close
          </Button>,
        ]}
        width={600}
      >
        <div className="crm-search-download-file__modal-content">
          <p>
            {searchResults?.notFound.join(", ") || "All SKUs were found"}
          </p>
        </div>
      </Modal>

      {searchResults && searchResults.data.length > 0 && availableColumns.length > 0 && (
        <Card className="crm-search-download-file__table-view-card">
          <Row gutter={[16, 0]} justify="space-between" align="middle" className="crm-search-download-file__table-header-row">
            <Col>
              <Title className="crm-search-download-file__table-title crm-search-download-file__table-title-inline" level={3}>
                Data Table
              </Title>
            </Col>
            <Col>
              <Space>
                <Button 
                  type="primary" 
                  size="large" 
                  icon={<FilterOutlined />}
                  onClick={handleOpenFilters}
                >
                  Choose Fields
                </Button>
                <Button 
                  type="primary" 
                  size="large" 
                  icon={<DownloadOutlined />}
                  onClick={handleDownloadExcel}
                  loading={downloading}
                  disabled={selectedColumns.length === 0 || !searchResults?.data?.some((result: MultipleSearchResponse['data'][0]) => 
                    result.matchingRows && result.matchingRows.length > 0
                  )}
                >
                  Download Excel Sheet
                </Button>
              </Space>
            </Col>
          </Row>
          <Col span={24} className="crm-search-download-file__table-container">
            {(() => {
              const { columns, dataSource } = buildTableData();
              
              if (columns.length === 0 || dataSource.length === 0) {
                return null;
              }

              const visibleRows = dataSource.slice(0, displayedRows);
              const hasMore = dataSource.length > displayedRows;

              return (
                <Fragment>
                  <div className="crm-search-download-file__pivot-table">
                    <Table
                      columns={columns}
                      dataSource={visibleRows}
                      pagination={false}
                      scroll={{ x: 'max-content' }}
                      className="crm-search-download-file__data-table"
                      bordered
                    />
                  </div>
                  {hasMore && (
                    <Row justify="center" className="crm-search-download-file__show-more-row">
                      <Col>
                        <Button
                          type="primary"
                          onClick={handleShowMore}
                          size="large"
                        >
                          Show More ({dataSource.length - displayedRows} remaining)
                        </Button>
                      </Col>
                    </Row>
                  )}
                  {!hasMore && dataSource.length > 10 && (
                    <Row justify="center" className="crm-search-download-file__show-more-row">
                      <Col>
                        <span className="crm-search-download-file__showing-all-text">
                          Showing all {dataSource.length} rows
                        </span>
                      </Col>
                    </Row>
                  )}
                </Fragment>
              );
            })()}
          </Col>
        </Card>
      )}

      <ColumnSelector
        open={filtersOpen}
        onCancel={handleCancelFilters}
        onSave={handleSaveSelectedColumns}
        saving={saving}
        availableColumns={availableColumns}
        selectedColumns={tempSelectedColumns}
        defaultColumns={defaultColumns}
        onColumnChange={handleColumnSelection}
        missingRequiredFields={missingRequiredFields}
        allStandardHeaders={getAllStandardHeaderDisplayNames()}
      />
    </div>
  );
};

export default MultipleSKU;
