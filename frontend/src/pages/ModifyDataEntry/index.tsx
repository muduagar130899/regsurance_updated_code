import { Card, Row, Col, Table, Input, Spin, Typography, Button } from "antd";
import { SaveOutlined } from "@ant-design/icons";
import type { InputRef } from "antd";
import React, { useState, useEffect, useRef } from "react";
import type { ColumnsType } from "antd/es/table";
import axiosInstance from "../../utils/axiosInstance";
import { useSelector } from "react-redux";
import type { RootState } from "../../redux/store";
import { useNotification } from "../../components";
import { DATA_NOTIFICATIONS } from "../../constants/notifications";
import { getFieldNameFromRefinedName } from "@common-library";
import { UploadsDataProvider } from "../SearchDownload/common/UploadsDataContext.tsx";
import { useFetchUserUploads } from "../SearchDownload/common/useFetchUserUploads";
import { mergeStandardHeadersWithAvailable } from "../SearchDownload/common/standardHeaders";
import type { MultipleSearchResponse } from "../SearchDownload/common/types";
import "../SearchDownload/index.scss";
import "./index.scss";

const { Title } = Typography;

interface EditableCellProps {
  editing: boolean;
  dataIndex: string;
  title: string;
  inputType: 'text' | 'number';
  record: Record<string, string | number>;
  index: number;
  children: React.ReactNode;
  save: (record: Record<string, string | number>) => void;
  onClick?: () => void;
}

const EditableCell: React.FC<EditableCellProps> = ({
  editing,
  dataIndex,
  inputType,
  children,
  save,
  record,
  onClick,
  ...restProps
}) => {
  const [value, setValue] = useState<string | number>('');
  const inputRef = useRef<InputRef>(null);

  useEffect(() => {
    if (editing) {
      setValue(record[dataIndex] || '');
      // Set cursor to start when editing starts (handles autoFocus case)
      // Use double requestAnimationFrame to ensure it happens after browser's default focus behavior
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (inputRef.current?.input) {
            inputRef.current.input.setSelectionRange(0, 0);
          }
        });
      });
    }
  }, [editing, dataIndex, record]);

  const handleSave = () => {
    const updatedRecord = { ...record, [dataIndex]: value };
    save(updatedRecord);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    // Set cursor to start when input is focused (handles manual focus case)
    // Use requestAnimationFrame to ensure it happens after browser's default focus behavior
    requestAnimationFrame(() => {
      e.target.setSelectionRange(0, 0);
    });
  };

  if (!editing) {
    return (
      <td 
        {...restProps}
        onClick={onClick}
        style={{ cursor: 'pointer' }}
      >
        {children}
      </td>
    );
  }

  return (
    <td {...restProps}>
      <Input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onPressEnter={handleSave}
        onBlur={handleSave}
        onFocus={handleFocus}
        type={inputType}
        autoFocus
      />
    </td>
  );
};

const ModifyDataEntryContent: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [availableColumns, setAvailableColumns] = useState<string[]>([]);
  const [editingKey, setEditingKey] = useState<string>('');
  const [tableData, setTableData] = useState<Array<Record<string, string | number>>>([]);
  const [searchResults, setSearchResults] = useState<MultipleSearchResponse | null>(null);
  const user = useSelector((state: RootState) => state.user);
  const { show } = useNotification();
  const dataLoadedRef = useRef<boolean>(false);

  // Fetch user uploads once at parent level (shared across all tabs)
  useFetchUserUploads();

  // Load all data on mount (only once)
  useEffect(() => {
    if (!user?.id || dataLoadedRef.current) return;

    const loadEditData = async () => {
      dataLoadedRef.current = true;
      setLoading(true);
      try {
        // Fetch all data from the new edit-data endpoint
        const response = await axiosInstance.get(
          `/documents/edit-data`,
          {
            withCredentials: true,
          }
        );

        if (!response.data?.success) {
          show(response.data);
          dataLoadedRef.current = false; // Reset on error so retry is possible
          return;
        }

        const results = response.data as MultipleSearchResponse;
        setSearchResults(results);
        
        if (results?.data?.[0]) {
          const uploadData = results.data[0];
          
          // Extract standardized headers from API
          const standardizedHeadersFromAPI = uploadData.headers?.standardizedHeaders || [];
          // Only include columns that were actually uploaded
          const allAvailableColumns = mergeStandardHeadersWithAvailable(standardizedHeadersFromAPI);
          setAvailableColumns(allAvailableColumns);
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

    loadEditData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Build table data when searchResults or availableColumns changes
  useEffect(() => {
    if (!searchResults || searchResults.data.length === 0 || availableColumns.length === 0) {
      setTableData([]);
      return;
    }

    // Flatten all rows from all SKUs (same logic as multipleSKU)
    const allRows: Array<Record<string, string | number>> = [];
    
    searchResults.data.forEach((result: MultipleSearchResponse['data'][0]) => {
      const structuredMapping = result.headers?.structuredMapping || {};
      
      result.matchingRows.forEach((row: { rowIndex: number; data: Record<string, string> }) => {
        const rowData: Record<string, string | number> = {
          key: `${result.sku}-${row.rowIndex}`,
          sku: result.sku,
        };
        
        // Add data for each available column
        availableColumns.forEach((columnName) => {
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

    setTableData(allRows);
  }, [searchResults, availableColumns]);

  const isEditing = (record: Record<string, string | number>, dataIndex: string) => {
    return editingKey === `${record.key}-${dataIndex}`;
  };

  const edit = (record: Record<string, string | number>, dataIndex: string) => {
    setEditingKey(`${record.key}-${dataIndex}`);
  };

  const save = (record: Record<string, string | number>) => {
    const newData = [...tableData];
    const index = newData.findIndex((item) => item.key === record.key);
    if (index > -1) {
      const updatedRecord = { ...newData[index], ...record };
      newData[index] = updatedRecord;
      setTableData(newData);
      setEditingKey('');
    }
  };

  const handleSaveData = async () => {
    setSaving(true);
    try {
      // TODO: Implement API call to save all modified data
      console.log('Saving all data:', tableData);
      // await axiosInstance.post('/documents/save-edit-data', { data: tableData });
      show({ type: 'success', heading: 'Success', message: 'Data saved successfully' });
    } catch (err) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
      } else {
        show(null);
      }
    } finally {
      setSaving(false);
    }
  };

  // Build columns with editable cells (same structure as multipleSKU but with editable cells)
  const buildColumns = (): ColumnsType<Record<string, string | number>> => {
    const columns: ColumnsType<Record<string, string | number>> = [
      ...availableColumns.map((col) => ({
        title: col,
        dataIndex: col,
        key: col,
        width: 210,
        minWidth: 150,
        editable: true,
        onCell: (record: Record<string, string | number>) => ({
          record,
          editing: isEditing(record, col),
          dataIndex: col,
          title: col,
          inputType: 'text' as const,
          save,
          onClick: () => {
            if (!isEditing(record, col)) {
              edit(record, col);
            }
          },
        }),
      })),
    ];

    return columns;
  };

  const components = {
    body: {
      cell: EditableCell,
    },
  };

  if (loading) {
    return (
      <div className="crm-search-download-file">
        <Card className="crm-search-download-file__card">
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
            <Spin size="large" />
          </div>
        </Card>
      </div>
    );
  }

  const { columns, dataSource } = (() => {
    if (!searchResults || searchResults.data.length === 0 || availableColumns.length === 0) {
      return { columns: [], dataSource: [] };
    }
    return { columns: buildColumns(), dataSource: tableData };
  })();

  return (
    <div className="crm-search-download-file">
      <Title className="crm-search-download-file__table-title" level={3}>
        Modify Data Entries (WIP)
      </Title>
      <Card className="crm-search-download-file__card">
        <Row gutter={[24, 16]}>
          {searchResults && searchResults.data.length > 0 && availableColumns.length > 0 && (
            <Col span={24}>
                  {columns.length > 0 && dataSource.length > 0 ? (
                    <>
                      <div className="crm-search-download-file__pivot-table">
                        <Table
                          columns={columns}
                          dataSource={dataSource}
                          components={components}
                          pagination={false}
                          scroll={{ x: 'max-content' }}
                          className="crm-search-download-file__data-table"
                          bordered
                          rowHoverable={false}
                        />
                      </div>
                      <Row justify="end" className="crm-search-download-file__save-button-container">
                        <Col>
                          <Button
                            type="primary"
                            icon={<SaveOutlined />}
                            onClick={handleSaveData}
                            loading={saving}
                            size="large"
                            className="crm-search-download-file__save-columns-button"
                          >
                            Save Data
                          </Button>
                        </Col>
                      </Row>
                    </>
                  ) : null}
            </Col>
          )}
        </Row>
      </Card>
    </div>
  );
};

const ModifyDataEntry: React.FC = () => {
  return (
    <UploadsDataProvider>
      <ModifyDataEntryContent />
    </UploadsDataProvider>
  );
};

export default ModifyDataEntry;
