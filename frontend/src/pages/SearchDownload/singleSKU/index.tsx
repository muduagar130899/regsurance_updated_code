import { Typography, Button, Card, Space, AutoComplete, Table, Row, Col } from "antd";
import type { ColumnsType } from "antd/es/table";
import { SearchOutlined, DownloadOutlined, FilterOutlined } from "@ant-design/icons";
import React, { useState, useEffect, useRef } from "react";
import axiosInstance from "../../../utils/axiosInstance";
import { useSelector } from "react-redux";
import type { RootState } from "../../../redux/store";
import { NProgress, useNotification } from "../../../components";
import { SEARCH_NOTIFICATIONS, DOWNLOAD_NOTIFICATIONS } from "../../../constants/notifications";
import { useLocation } from "react-router-dom";
import { generateSingleSKUExcel, getPivotTableConfig } from "./singleSKUExcelGenerator";
import ColumnSelector from "../common/ColumnSelector";
import { useUploadsData } from "../common/useUploadsData";
import { DEFAULT_COLUMN_FIELDS } from "../common/types";
import type { SearchResponseData } from "../common/types";
import { useSaveSelectedView } from "../common/useSaveSelectedView";
import { mergeStandardHeadersWithAvailable, getMissingRequiredFields, getAllStandardHeaderDisplayNames } from "../common/standardHeaders";
import "../index.scss";

const { Title } = Typography;

const SingleSKU: React.FC = () => {
  const [searchValue, setSearchValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<string[]>([]);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [defaultColumns, setDefaultColumns] = useState<string[]>([]);
  const [missingRequiredFields, setMissingRequiredFields] = useState<string[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [hasSKUs, setHasSKUs] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [currentUploadId, setCurrentUploadId] = useState<string | null>(null);
  const [viewLocked, setViewLocked] = useState(false);
  const { uploadsData, allSKUs } = useUploadsData();
  const [searchResponseData, setSearchResponseData] = useState<SearchResponseData | null>(null);
  const location = useLocation();
  const user = useSelector((state: RootState) => state.user);
  const { show } = useNotification();

  // Save selected view hook
  const { saving, saveSelectedView } = useSaveSelectedView({
    userID: user?.id ?? undefined,
    currentUploadId,
    viewType: 'single',
  });

  // Use SKUs from context (fetched by parent component)
  useEffect(() => {
    if (allSKUs && allSKUs.length > 0) {
      setHasSKUs(true);
    } else {
      setHasSKUs(false);
    }
  }, [allSKUs]);

  // Sync selectedColumns when uploadsData changes in shared context (real-time updates)
  useEffect(() => {
    if (currentUploadId && searchResults && searchResults.length > 0) {
      const matchingUpload = uploadsData.find((upload) => upload._id === currentUploadId);
      const savedColumns = matchingUpload?.singleSKUSelectedColumns;
      if (savedColumns && savedColumns.length > 0) {
        const standardizedHeaders = searchResults;
        const validSavedView = standardizedHeaders.filter((col: string) =>
          savedColumns.includes(col)
        );
        if (validSavedView.length > 0) {
          // Only update if the columns are different (avoid infinite loops)
          const currentColumnsStr = [...selectedColumns].sort().join(',');
          const newColumnsStr = [...validSavedView].sort().join(',');
          if (currentColumnsStr !== newColumnsStr) {
            setSelectedColumns(validSavedView);
            setViewLocked(true);
          }
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadsData, currentUploadId, searchResults]);

  // Track if we've already processed the query parameter to prevent duplicate searches
  const queryProcessedRef = React.useRef<string>('');

  // Handle query parameter for search string (after handleSearch is defined)
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const searchString = searchParams.get('string');
    const fromRecentSearches = searchParams.get('from') === 'recent-searches';

    if (!searchString) return;

    // Clean and check if it's actually multiple SKUs (not just trailing comma)
    const cleanedString = searchString.trim().replace(/,$/, ''); // Remove trailing comma
    const skuList = cleanedString.split(',').map(s => s.trim()).filter(s => s.length > 0);

    // Only process if it's a single SKU (one SKU after cleaning) - skip if multiple SKUs
    if (skuList.length > 1) {
      return; // This is a multiple SKU search, skip processing in SingleSKU component
    }

    // Create a unique key for this search to prevent duplicate processing
    const searchKey = `${cleanedString}-${fromRecentSearches}`;

    if (cleanedString && user?.id && queryProcessedRef.current !== searchKey) {
      // Mark this query as processed
      queryProcessedRef.current = searchKey;

      // Set the search value and trigger search (use the first/only SKU)
      const singleSKU = skuList[0] || cleanedString;
      setSearchValue(singleSKU);
      handleSearch(singleSKU, fromRecentSearches);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search, user?.id]);

  const handleSearch = async (value: string, fromRecentSearches: boolean = false) => {
    if (!user?.id || !value) {
      show(SEARCH_NOTIFICATIONS.SEARCH_REQUIRED);
      return;
    }

    setLoading(true);
    try {
      const requestBody: { userID: number; sku: string; from?: string } = {
        userID: user.id,
        sku: value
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

      const results = response.data || [];

      // Surface backend notification (success message) if provided
      show(response.data);

      // Get uploadId from the filterItem response
      let uploadIdForView: string | null = null;
      let savedViewForUpload: string[] | null = null;

      if (results?.data?.[0]?.uploadId) {
        uploadIdForView = results.data[0].uploadId;

        // Use shared uploads data to get the saved view (real-time updates from context)
        const matchingUpload = uploadsData.find((upload) => upload._id === uploadIdForView);
        if (matchingUpload) {
          savedViewForUpload = matchingUpload.singleSKUSelectedColumns || null;
        }
      }

      setCurrentUploadId(uploadIdForView);

      // Store the full response data for table view
      setSearchResponseData(results);
      // Extract standardized headers from the first upload's headers
      const standardizedHeadersFromAPI = results?.data?.[0]?.headers?.standardizedHeaders || [];
      // Only include columns that were actually uploaded
      const allAvailableColumns = mergeStandardHeadersWithAvailable(standardizedHeadersFromAPI);
      setSearchResults(allAvailableColumns);

      // Calculate missing required fields
      const missingFields = getMissingRequiredFields(standardizedHeadersFromAPI);
      setMissingRequiredFields(missingFields);

      // Define default columns that should be auto-selected
      const availableDefaultFields = DEFAULT_COLUMN_FIELDS.filter((field: string) =>
        allAvailableColumns.some((header: string) => header === field)
      );

      setDefaultColumns(availableDefaultFields);

      // If saved view exists, use it; otherwise use defaults
      // New columns (not in saved view) will appear unchecked by default
      if (savedViewForUpload && savedViewForUpload.length > 0 && !viewLocked) {
        // Validate saved columns exist in current headers and sort by original order
        // Only include columns that exist in allAvailableColumns (backward compatibility)
        const validSavedColumns = allAvailableColumns.filter((col: string) =>
          savedViewForUpload.includes(col)
        );
        if (validSavedColumns.length > 0) {
          // Keep saved columns as-is (new columns not in saved view will be unchecked)
          setSelectedColumns(validSavedColumns);
          setViewLocked(true); // Lock the view since we have a saved one
          // Don't show modal if we have a valid saved view
          // Backend notification already shown via show(response.data) above
        } else {
          const sortedDefaults = allAvailableColumns.filter((col: string) => availableDefaultFields.includes(col));
          setSelectedColumns(sortedDefaults);
          setViewLocked(false);
          // No valid saved view, show modal by default (unless coming from recent searches)
          if (!fromRecentSearches) {
            setFiltersOpen(true);
          }
          // Backend notification already shown via show(response.data) above
        }
      } else if (!viewLocked) {
        // No saved view, use defaults and show modal (unless coming from recent searches)
        const sortedDefaults = allAvailableColumns.filter((col: string) => availableDefaultFields.includes(col));
        setSelectedColumns(sortedDefaults);
        setViewLocked(false);
        // Only show modal if not coming from recent searches
        if (!fromRecentSearches) {
          setFiltersOpen(true);
        }
        // Backend notification already shown via show(response.data) above
      } else {
        // View is locked
        // Backend notification already shown via show(response.data) above
      }

      // Show "No Results" notification once (queryProcessedRef prevents duplicates)
      if (!results?.data || results?.data.length === 0) {
        show(SEARCH_NOTIFICATIONS.NO_RESULTS());
      }
    } catch (err: unknown) {
      setSearchResults([]);
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
      } else {
        show(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Only allow numbers
  const handleInputChange = (value: string | undefined) => {
    // Handle undefined/null values (e.g., from clear button)
    const stringValue = value || '';
    const numericValue = stringValue.replace(/[^0-9]/g, '');
    setSearchValue(numericValue);

    // If input is cleared, reset search response data but keep table structure
    if (numericValue === '' && searchResponseData) {
      const firstItem = searchResponseData.data[0];
      setSearchResponseData({
        success: true,
        message: '',
        data: [{
          sku: firstItem?.sku || '',
          uploadId: firstItem?.uploadId || '',
          headers: firstItem?.headers || {
            headersMapped: 0,
            original: [],
            standardizedHeaders: [],
            structuredMapping: {}
          },
          matchingRows: []
        }]
      });
    }
  };

  // Don't trigger search if "No results found" is selected
  const handleAutoCompleteSelect = (value: string) => {
    if (value === '' || value === 'no-results') return;
    setSearchValue(value);
    handleSearch(value);
  };

  const handleColumnSelection = (checkedValues: string[]) => {
    // Ensure default columns are always included
    const allSelected = [...new Set([...defaultColumns, ...checkedValues])];
    // Sort selected columns to match the order in searchResults (header array)
    const sortedSelection = searchResults.filter(col => allSelected.includes(col));
    setSelectedColumns(sortedSelection);
  };

  const handleSaveSelectedColumns = async () => {
    const saved = await saveSelectedView(selectedColumns);
    if (saved) {
      setViewLocked(true); // Lock the view after save
      setFiltersOpen(false); // Close modal after successful save
    }
  };

  const handleDownloadExcel = async () => {
    if (selectedColumns.length === 0) {
      show(DOWNLOAD_NOTIFICATIONS.NO_SELECTION);
      return;
    }

    // Check if there's actual data
    const hasData = searchResponseData?.data?.some(upload =>
      upload.matchingRows && upload.matchingRows.length > 0
    ) || false;

    if (!hasData) {
      show(DOWNLOAD_NOTIFICATIONS.NO_DATA_DOWNLOAD);
      return;
    }

    setDownloading(true);
    try {
      await generateSingleSKUExcel({
        searchResponseData,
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
      <NProgress isAnimating={loading} key={location.key} />
      <Card className="crm-search-download-file__card">
        <Row gutter={[0, 16]}>
          {hasSKUs ? (                //---------------changed--------------
            <Col span={24}>
              <Row gutter={[0, 16]} className="crm-search-download-file__search-container">
                <Col span={24}>
                  <p className="crm-search-download-file__search-title">
                    Select or search for your SKU ID / Product ID / Material ID
                  </p>
                </Col>
                <Col span={24}>
                  <Space.Compact className="crm-search-download-file__search-input-container">
                    <AutoComplete
                      placeholder="Enter SKU number (numbers only)"
                      value={searchValue}
                      onChange={handleInputChange}
                      onSelect={handleAutoCompleteSelect}
                      onClear={() => {
                        setSearchValue('');
                        handleInputChange(''); // Use the same handler to ensure consistency
                      }}
                      allowClear={true}
                      options={(() => {
                        // Always filter based on search value, but show all if empty
                        const filteredSKUs = searchValue.length === 0
                          ? allSKUs
                          : allSKUs.filter(sku => sku.toUpperCase().includes(searchValue.toUpperCase()));

                        // If no results found, show "No results found" message
                        if (filteredSKUs.length === 0) {
                          return [{
                            value: 'no-results',
                            label: 'No results found',
                            disabled: true,
                            className: 'crm-search-download-file__no-results-found'
                          }];
                        }

                        // Return filtered SKUs with highlighting if search term exists
                        return filteredSKUs.map(sku => ({
                          value: sku,
                          label: searchValue.length > 0 ? (
                            <span
                              dangerouslySetInnerHTML={{
                                __html: sku.replace(
                                  new RegExp(`(${searchValue})`, 'gi'),
                                  `<mark class="crm-search-download-file__highlight-mark">$1</mark>`
                                )
                              }}
                            />
                          ) : sku,
                          className: 'crm-search-download-file__sku-dropdown-item'
                        }));
                      })()}
                      disabled={loading}
                      size="large"
                      className="crm-search-download-file__autocomplete"
                    />
                    <Button
                      type="primary"
                      className="crm-search-download-file__search-button"
                      icon={<SearchOutlined />}
                      onClick={() => handleSearch(searchValue)}
                      loading={loading}
                      disabled={loading || !searchValue || (searchValue.length > 0 && allSKUs.filter(sku => sku.toUpperCase().includes(searchValue.toUpperCase())).length === 0)}
                      size="large"
                    >
                    </Button>
                  </Space.Compact>
                </Col>

                {searchResults.length > 0 && (      ///---------changed
                  <Col span={6}>
                    <Space.Compact className="crm-search-download-file__show-filters-button">
                      <Button
                        type="primary"
                        size="large"
                        icon={<FilterOutlined />}
                        onClick={() => setFiltersOpen(true)}
                      >
                        Choose Fields
                      </Button>
                    </Space.Compact>
                  </Col>
                )}
              </Row>
            </Col>
          ) : (
            <Col span={24}>
              <Row className="crm-search-download-file__no-skus-message">
                <Col>
                  <p className="crm-search-download-file__no-skus-message-text">
                    No SKUs are available for your account.
                  </p>
                </Col>
              </Row>
            </Col>
          )}
        </Row>
      </Card>
      <ColumnSelector
        open={filtersOpen}
        onCancel={() => setFiltersOpen(false)}
        onSave={handleSaveSelectedColumns}
        saving={saving}
        availableColumns={searchResults}
        selectedColumns={selectedColumns}
        defaultColumns={defaultColumns}
        onColumnChange={handleColumnSelection}
        missingRequiredFields={missingRequiredFields}
        allStandardHeaders={getAllStandardHeaderDisplayNames()}
      />
      {
        searchResponseData && defaultColumns.length > 0 && (
          <Card className="crm-search-download-file__table-view-card">
            <Row gutter={[0, 16]}>
              <Col span={24}>
                <Title className="crm-search-download-file__table-title" level={3}>
                  SKU Details
                </Title>
              </Col>
              <Col span={24} className="crm-search-download-file__summary-section">
                {(() => {
                  const firstUpload = searchResponseData?.data?.[0];
                  const firstRow = firstUpload?.matchingRows?.[0]?.data || {} as Record<string, string>;
                  const hasData = firstUpload?.matchingRows && firstUpload.matchingRows.length > 0;

                  const summaryColumns: ColumnsType = [
                    {
                      title: '',
                      dataIndex: 'label',
                      key: 'label',
                      className: 'crm-search-download-file__summary-label',
                    },
                    {
                      title: '',
                      dataIndex: 'value',
                      key: 'value',
                      className: 'crm-search-download-file__summary-value',
                    },
                  ];

                  const summaryDataSource = [
                    {
                      key: 'product-sku',
                      label: 'Product SKU',
                      value: hasData ? (firstRow.product_sku || '-') : '',
                    },
                    {
                      key: 'product-name',
                      label: 'Product Name',
                      value: hasData ? (firstRow.product_name || '-') : '',
                    },
                    {
                      key: 'packaging-assembly-id',
                      label: 'Packaging Assembly ID',
                      value: hasData ? (firstRow.packaging_assembly_id || '-') : '',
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
                      showHeader={false}
                    />
                  );
                })()}
              </Col>
              <Col span={24} className="crm-search-download-file__table-container">
                <div className="crm-search-download-file__pivot-table">
                  {(() => {
                    const { columns, dataSource } = getPivotTableConfig({ searchResponseData, selectedColumns });
                    // Show table structure even when empty (columns exist but dataSource might be empty)
                    if (columns.length === 0) return null;

                    // If dataSource is empty but columns exist, create empty rows based on otherColumns
                    let displayDataSource = dataSource;
                    if (dataSource.length === 0 && columns.length > 1) {
                      const summaryFields = ['Product SKU', 'Product Name', 'Packaging Assembly ID'];
                      const filteredColumns = selectedColumns.filter(column => !summaryFields.includes(column));
                      const packagingLevelColumn = filteredColumns.find(column =>
                        column.toLowerCase().includes('packaging') && column.toLowerCase().includes('level')
                      );
                      const otherColumns = filteredColumns.filter(col => col !== packagingLevelColumn);

                      // Create empty rows for each other column with empty value columns
                      displayDataSource = otherColumns.map((column, rowIndex) => {
                        const rowData: Record<string, string> = {
                          key: `row_${rowIndex}`,
                          label: column,
                        };
                        for (let i = 1; i < columns.length; i++) {
                          const col = columns[i];
                          if ('dataIndex' in col && col.dataIndex) {
                            rowData[String(col.dataIndex)] = '';
                          }
                        }
                        return rowData;
                      });
                    }

                    return (
                      <Table
                        columns={columns}
                        dataSource={displayDataSource}
                        pagination={false}
                        scroll={{ x: 'max-content' }}
                        className="crm-search-download-file__pivot-table-content"
                        bordered
                      />
                    );
                  })()}
                </div>
              </Col>
              <Col span={24}>
                <Row justify="end" className="crm-search-download-file__save-button-container">
                  <Col>
                    {(() => {
                      const hasData = searchResponseData?.data?.some((upload: SearchResponseData['data'][0]) =>
                        upload.matchingRows && upload.matchingRows.length > 0
                      ) || false;

                      return (
                        <Button
                          type="primary"
                          icon={<DownloadOutlined />}
                          onClick={handleDownloadExcel}
                          loading={downloading}
                          disabled={selectedColumns.length === 0 || !hasData}
                          size="large"
                          className="crm-search-download-file__save-columns-button"
                        >
                          Download Excel Sheet
                        </Button>
                      );
                    })()}
                  </Col>
                </Row>
              </Col>
            </Row>
          </Card>
        )
      }
    </div>
  );
};

export default SingleSKU;
