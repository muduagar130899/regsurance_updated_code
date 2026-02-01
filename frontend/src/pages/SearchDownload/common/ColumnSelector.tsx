import { Typography, Button, Modal, Checkbox, Row, Col, Space } from "antd";
import React from "react";
import "../index.scss";

const { Title, Text } = Typography;

interface ColumnSelectorProps {
  open: boolean;
  onCancel: () => void;
  onSave: () => void;
  saving?: boolean;
  availableColumns: string[]; // Columns that were uploaded (present in Excel)
  selectedColumns: string[];
  defaultColumns?: string[];
  onColumnChange: (checkedValues: string[]) => void;
  saveDisabled?: boolean;
  missingRequiredFields?: string[]; // Required fields that were not uploaded
  allStandardHeaders?: string[]; // All 47 standard headers to display
}

const ColumnSelector: React.FC<ColumnSelectorProps> = ({
  open,
  onCancel,
  onSave,
  saving = false,
  availableColumns,
  selectedColumns,
  defaultColumns = [],
  onColumnChange,
  saveDisabled = false,
  missingRequiredFields = [],
  allStandardHeaders = [],
}) => {
  const handleColumnSelection = (checkedValues: string[]) => {
    // Ensure default columns are always included
    const finalSelection = [...new Set([...defaultColumns, ...checkedValues])];
    onColumnChange(finalSelection);
  };

  // Normalize availableColumns to lowercase for case-insensitive comparison
  const normalizedAvailableColumns = availableColumns.map(col => col.toLowerCase().trim());
  
  // Calculate which headers are missing (not in uploaded Excel) - case-insensitive comparison
  const missingHeaders = allStandardHeaders.length > 0 
    ? allStandardHeaders.filter(header => {
        const normalizedHeader = header.toLowerCase().trim();
        return !normalizedAvailableColumns.includes(normalizedHeader);
      })
    : [];
  
  // All headers to display (available + missing)
  const allHeadersToDisplay = allStandardHeaders.length > 0
    ? allStandardHeaders
    : availableColumns;

  // Check if all available columns are selected (required + optional)
  const isAllSelected = availableColumns.every(col => selectedColumns.includes(col));

  const handleSelectAll = () => {
    if (isAllSelected) {
      // Deselect All: Keep only required columns (defaultColumns)
      onColumnChange([...defaultColumns]);
    } else {
      // Select All: Select all available columns (required + optional)
      const allSelection = [...new Set([...defaultColumns, ...availableColumns])];
      onColumnChange(allSelection);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={[
        <Button 
          key="cancel" 
          onClick={onCancel}
          className="crm-search-download-file__modal-footer-button"
        >
          Cancel
        </Button>,
        <Button
          key="save"
          type="primary"
          onClick={onSave}
          loading={saving}
          disabled={saveDisabled || selectedColumns.length === 0}
          className="crm-search-download-file__modal-footer-button"
        >
          Save
        </Button>,
      ]}
      className="crm-search-download-file__filters-modal"
      width="80vw"
    >
      <Space direction="vertical" size="small" style={{ width: '100%', marginBottom: 16 }}>
        <Title className="crm-search-download-file__main-title" level={3} style={{ margin: 0 }}>
          Choose Fields
        </Title>
        {missingHeaders.length > 0 && (
          <Text type="secondary" style={{ fontSize: '12px', color: '#ff4d4f', display: 'block', marginBottom: 8 }}>
            Fields in red are not available in uploaded excel sheet
          </Text>
        )}
        <Space style={{ width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {selectedColumns.length} of {availableColumns.length} columns selected
          </Text>
          <Button 
            type="link" 
            onClick={handleSelectAll}
            className="crm-search-download-file__select-all-button"
          >
            {isAllSelected ? 'Deselect All' : 'Select All'}
          </Button>
        </Space>
      </Space>
      <div className="crm-search-download-file__columns-container">
        <Checkbox.Group
          value={selectedColumns}
          onChange={handleColumnSelection}
          className="crm-search-download-file__checkbox-group"
        >
          <Row gutter={[16, 20]}>
            {/* Show all standard headers - available ones normally, missing ones in red */}
            {allHeadersToDisplay.map((column: string, index: number) => {
              const normalizedColumn = column.toLowerCase().trim();
              const isMissing = missingHeaders.includes(column);
              // Case-insensitive check for default columns and selected columns
              const isDefaultColumn = defaultColumns.some(col => col.toLowerCase().trim() === normalizedColumn);
              const isSelected = selectedColumns.some(col => col.toLowerCase().trim() === normalizedColumn);
              const isMissingRequired = missingRequiredFields.some(col => col.toLowerCase().trim() === normalizedColumn);
              
              return (
                <Col span={8} key={`header-${index}`}>
                  <Checkbox 
                    value={column} 
                    className="crm-search-download-file__checkbox-item"
                    disabled={isDefaultColumn || isMissing}
                    checked={(isDefaultColumn || isSelected) && !isMissing}
                  >
                    <span style={isMissing ? { color: '#ff4d4f' } : {}}>
                      {column}
                    </span>
                    {isDefaultColumn && !isMissing && (
                      <span className="crm-search-download-file__default-indicator"> (Required)</span>
                    )}
                    {isMissingRequired && (
                      <span className="crm-search-download-file__default-indicator" style={{ color: '#ff4d4f' }}> (Required - Not Available)</span>
                    )}
                  </Checkbox>
                </Col>
              );
            })}
          </Row>
        </Checkbox.Group>
      </div>
    </Modal>
  );
};

export default ColumnSelector;
