import { UploadOutlined, DeleteOutlined } from "@ant-design/icons";
import { Button, Upload, Typography, Progress, Modal, Table, Card as AntCard, Row, Col, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import { Card, useNotification } from "../../components";
import { UPLOAD_NOTIFICATIONS, DATA_NOTIFICATIONS } from "../../constants/notifications";
import { uploadFile, validateFile, simulateProgress, triggerLambdaProcessingManual } from "./upload";
import axiosInstance from "../../utils/axiosInstance";
import { formatDateTime } from "../../utils/dateFormatter";
import type { RootState } from "../../redux/store";
import "./index.scss";
import "../SearchDownload/index.scss";

const { Dragger } = Upload;
const { Title } =  Typography;

interface UploadRecord {
  id: number;
  documentKey: string;
  processing_status: string;
  originalName: string | null;
  uploadedBy: {
    id: number;
    name: string;
    email: string;
  } | null;
  uploadedAt: string;
}

const UploadData: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [uploadsData, setUploadsData] = useState<UploadRecord[]>([]);
  const [loadingUploads, setLoadingUploads] = useState(true);
  const [triggeringCleanup, setTriggeringCleanup] = useState<Record<number, boolean>>({});
  const [selectedRecordForCleanup, setSelectedRecordForCleanup] = useState<UploadRecord | null>(null);
  const { show } = useNotification();
  const fetchUploadsRef = useRef(false);
  const user = useSelector((state: RootState) => state.user);
  const normalizedRole = user.role?.toLowerCase() || '';
  const isSuperAdmin = normalizedRole === "superadmin";

  // Error handler for file validation
  const handleValidationError = (title: string, description: string) => {
    show({
      type: "error",
      heading: title,
      message: description,
    });
  };

  const handleRemoveFile = () => {
    Modal.confirm({
      title: "Remove Selected File",
      content: "Are you sure you want to remove the selected file?",
      okText: "Yes, Remove",
      cancelText: "Cancel",
      okType: "danger",
      onOk() {
        setSelectedFile(null);
        show(UPLOAD_NOTIFICATIONS.FILE_REMOVED);
      },
    });
  };

  // Fetch uploads data function
  const fetchUploads = useCallback(async () => {
    // Prevent duplicate concurrent calls
    if (fetchUploadsRef.current) {
      return;
    }
    
    fetchUploadsRef.current = true;
    setLoadingUploads(true);
    try {
      // Get user_id from Redux or query params if needed
      // For now, fetch all uploads (can be filtered by user_id query param)
      const response = await axiosInstance.get('/documents/all-uploads', {
        withCredentials: true,
      });
      
      if (response.data?.success) {
        const records = Array.isArray(response.data.data)
          ? response.data.data.map((item: Record<string, unknown>) => {
              const uploadedByRaw = item.uploadedBy as
                | Record<string, unknown>
                | null
                | undefined;

              const uploadedBy = uploadedByRaw
                ? {
                    id: Number(uploadedByRaw.id ?? 0),
                    name: String(uploadedByRaw.name ?? ""),
                    email: String(uploadedByRaw.email ?? ""),
                  }
                : null;

              return {
                id: Number(item.id),
                documentKey: String(item.documentKey ?? ""),
                processing_status: String(item.status ?? "unknown"),
                originalName:
                  typeof item.originalName === "string" && item.originalName.trim().length > 0
                    ? item.originalName
                    : null,
                uploadedBy,
                uploadedAt: String(item.uploadedAt ?? new Date().toISOString()),
              } satisfies UploadRecord;
            })
          : [];
        setUploadsData(records);
      } else {
        show(response.data);
      }
    } catch (err) {
      console.error('Error fetching uploads:', err);
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
      } else {
        show(null);
      }
      fetchUploadsRef.current = false; // Allow retry on error
    } finally {
      setLoadingUploads(false);
      fetchUploadsRef.current = false;
    }
  }, [show]);

  // Fetch uploads data on component mount (only once)
  useEffect(() => {
    fetchUploads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTriggerCleanup = (record: UploadRecord) => {
    if (!isSuperAdmin) {
      show(DATA_NOTIFICATIONS.ACCESS_DENIED);
      return;
    }

    if (record.processing_status !== 'PROCESSING') {
      show(DATA_NOTIFICATIONS.INVALID_STATUS);
      return;
    }

    setSelectedRecordForCleanup(record);
  };

  const confirmTriggerCleanup = async () => {
    if (!selectedRecordForCleanup) return;

    const record = selectedRecordForCleanup;
    setTriggeringCleanup(prev => ({ ...prev, [record.id]: true }));
    
    // Close modal immediately to allow parallel triggers
    setSelectedRecordForCleanup(null);
    
    // Trigger cleanup in background (fire and forget)
    triggerLambdaProcessingManual(record.documentKey, user.id || 0, isSuperAdmin, fetchUploads)
      .then(() => {
        show(DATA_NOTIFICATIONS.CLEANUP_TRIGGERED);
      })
      .catch(() => {
        show(DATA_NOTIFICATIONS.TRIGGER_FAILED);
      })
      .finally(() => {
        setTriggeringCleanup(prev => {
          const updated = { ...prev };
          delete updated[record.id];
          return updated;
        });
      });
  };

  const handleUpload = async () => {
    if (!validateFile(selectedFile, handleValidationError)) {
      return;
    }

    setLoading(true);
    setUploadProgress(0);
    
    // Simulate progress
    const progressInterval = simulateProgress(setUploadProgress, () => {
      // Progress reaches 90%, wait for actual upload to complete
    });
    
    if (selectedFile) {
      await uploadFile(
        selectedFile,
        (progress) => {
          // Real progress from axios
          clearInterval(progressInterval);
          setUploadProgress(progress);
        },
        async (message) => {
          // Success callback
          clearInterval(progressInterval);
          setUploadProgress(100);
          show(UPLOAD_NOTIFICATIONS.UPLOAD_SUCCESSFUL(message));
          
          // Reset progress after a short delay
          setTimeout(() => {
            setUploadProgress(0);
          }, 1000);
          
          setSelectedFile(null);
          
          // Show information modal after successful upload
          setIsInfoModalOpen(true);
          
          // Refresh uploads list to show the newly uploaded file
          await fetchUploads();
        },
        (title, description) => {
          // Error callback
          clearInterval(progressInterval);
          setUploadProgress(0);
          handleValidationError(title, description);
        },
        fetchUploads, // Pass refresh callback for background lambda trigger
        user.id || undefined // Pass user ID for security validation
      );
    }
    
    setLoading(false);
  };

  // Table columns definition - matching SearchDownload summary table style
  const baseColumns: ColumnsType<UploadRecord> = [
    {
      title: 'File Name',
      dataIndex: 'originalName',
      key: 'originalName',
      ellipsis: true,
      width: '25%',
      render: (value: string | null) => value || 'N/A',
    },
    {
      title: 'Uploaded By',
      dataIndex: 'uploadedBy',
      key: 'uploadedBy',
      render: (value: UploadRecord['uploadedBy']) => {
        if (!value) {
          return 'N/A';
        }
        return value.name || value.email || 'User';
      },
    },
    {
      title: 'Uploaded At',
      dataIndex: 'uploadedAt',
      key: 'uploadedAt',
      render: (date: string) => formatDateTime(date),
    },
    {
      title: 'Records',
      dataIndex: 'records',
      key: 'records',
      render: (value: string | null) => value || 'N/A',
    },
    {
      title: 'Status',
      dataIndex: 'processing_status',
      key: 'processing_status',
      render: (status: string) => {
        const statusColors: Record<string, string> = {
          'PROCESSING': '#3b82f6',
          'FAILED': '#ef4444',
          'COMPLETED': '#8b5cf6',
        };
        return (
          <span style={{ 
            color: statusColors[status] || '#6b7280',
            fontWeight: 500 
          }}>
            {status}
          </span>
        );
      },
    },
  ];
  // Add Cleanup Status column only for super admin
  const columns: ColumnsType<UploadRecord> = [
    ...baseColumns,
    ...(isSuperAdmin
      ? [
          {
            title: 'Cleanup Status',
            key: 'actions',
            width: '15%',
            render: (_: unknown, record: UploadRecord) => {
              // Only show trigger button for PROCESSING status
              if (record.processing_status === 'PROCESSING') {
                return (
                  <Button
                    type="primary"
                    block
                    className="crm-supplier-upload-file__trigger-button"
                    loading={triggeringCleanup[record.id]}
                    onClick={() => handleTriggerCleanup(record)}
                  >
                    Trigger
                  </Button>
                );
              } else {
                return (
                  <Tag color="green">Cleaned</Tag>
                );
              }
            },
          },
        ]
      : []),
  ];

  return (
    <div className="crm-supplier-upload-file">
      <Title className="crm-supplier-upload-file__main-title" level={3}>
        Upload Packaging Data
      </Title>
      <Card  className="crm-supplier-upload-file__upload-card">
        <div  className="crm-supplier-upload-file__upload-inner">
          <Dragger
            beforeUpload={(file, fileList) => {
              // Check if more than one file is being uploaded
              if (fileList.length > 1) {
                show(UPLOAD_NOTIFICATIONS.MULTIPLE_FILES);
                return Upload.LIST_IGNORE;
              }

              // Use centralized validation
              if (!validateFile(file, handleValidationError)) {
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
            className="crm-supplier-upload-file__dragger"
            style={{
              backgroundColor: "#ffffff",
              border:"0",
            }}
          >
            <p className="ant-upload-drag-icon crm-supplier-upload-file__drag-icon">
              <UploadOutlined />
            </p>
            <p className="ant-upload-text crm-supplier-upload-file__drag-text">
              Drag and drop your file here
            </p>
            <p className="crm-supplier-upload-file__or">or</p>
            <Button
              type="primary"
              icon={<UploadOutlined />}
              className="crm-supplier-upload-file__upload-btn"
            >
              Upload File
            </Button>
            <p className="crm-supplier-upload-file__formats">
              Supported formats: Excel (.xlsx, .xls), CSV (.csv)
            </p>
          </Dragger>
          {selectedFile && (
            <div className="crm-supplier-upload-file__selected-file">
              <div className="crm-supplier-upload-file__selected-file-inner">
                <div>
                  <p className="crm-supplier-upload-file__selected-name">
                    Selected file: {selectedFile.name}
                  </p>
                  <p className="crm-supplier-upload-file__selected-size">
                    Size: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={handleRemoveFile}
                  size="large"
                  className="crm-supplier-upload-file__remove-btn"
                />
              </div>
            </div>
          )}
          {selectedFile && (
            <div className="crm-supplier-upload-file__submit-row">
              <Button
                type="primary"
                icon={<UploadOutlined />}
                className="crm-supplier-upload-file__submit-btn crm-supplier-upload-file__submit-btn--has-file"
                onClick={handleUpload}
                loading={loading}
              >
                {loading ? "Processing..." : "Process file..."}
              </Button>
            </div>
          )}
          {loading && (
            <div className="crm-supplier-upload-file__progress-wrap">
              <Progress
                percent={uploadProgress}
                status={uploadProgress === 100 ? "success" : "active"}
                strokeColor={{
                  "0%": "#40A9FF",
                  "100%": "#87d068",
                }}
              />
              <p className="crm-supplier-upload-file__progress-text">
                Processing Excel file...
              </p>
            </div>
          )}
        </div>
      </Card>
      <Modal
        title={
          <Title level={3} style={{ margin: 0, fontSize: '20px', fontWeight: 600 }}>
            Data Upload Processing
          </Title>
        }
        open={isInfoModalOpen}
        onCancel={() => setIsInfoModalOpen(false)}
        footer={[
          <Button className="crm-supplier-upload-file__info-modal-button" key="ok" type="primary" onClick={() => setIsInfoModalOpen(false)}>
            I Understand
          </Button>
        ]}
        width={600}
      >
        <ul style={{ 
          margin: "30px 0 0 0", 
          paddingLeft: "20px", 
          color: "#6b7280", 
          lineHeight: "1.6",
          fontSize: "14px",
          textAlign: "left"
        }}>
          <li style={{ marginBottom: "8px" }}>
            Your data has been uploaded and it will take some time to process (clean and store)
          </li>
          <li style={{ marginBottom: "8px" }}>
            Once completed, an email will be triggered to keep you informed about further steps
          </li>
          <li style={{ marginBottom: "0", fontWeight: 500, color: "#374151" }}>
            <strong>Note:</strong> If you upload the same Excel data again, previous data will be overridden
          </li>
        </ul>
      </Modal>

      {/* Trigger Cleanup Confirmation Modal */}
      <Modal
        title="Trigger Cleanup"
        open={!!selectedRecordForCleanup}
        centered
        onCancel={() => {
          if (selectedRecordForCleanup && triggeringCleanup[selectedRecordForCleanup.id]) {
            return;
          }
          setSelectedRecordForCleanup(null);
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => setSelectedRecordForCleanup(null)}
            disabled={selectedRecordForCleanup ? triggeringCleanup[selectedRecordForCleanup.id] : false}
          >
            Cancel
          </Button>,
          <Button
            key="trigger"
            type="primary"
            loading={selectedRecordForCleanup ? triggeringCleanup[selectedRecordForCleanup.id] : false}
            onClick={confirmTriggerCleanup}
          >
            Trigger Cleanup
          </Button>,
        ]}
      >
        {selectedRecordForCleanup && (
          <div>
            <Row gutter={[0, 16]}>
              <Col span={24}>
                <Typography.Paragraph>
                  Are you sure you want to trigger cleanup for this file?
                </Typography.Paragraph>
              </Col>
              <Col span={24}>
                <div style={{ 
                  padding: '12px', 
                  backgroundColor: '#f6f8fa', 
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb'
                }}>
                  <div style={{ marginBottom: '8px' }}>
                    <Typography.Text strong>File Name: </Typography.Text>
                    <Typography.Text>{selectedRecordForCleanup.originalName || selectedRecordForCleanup.documentKey}</Typography.Text>
                  </div>
                  <div>
                    <Typography.Text strong>Status: </Typography.Text>
                    <Tag color="blue">{selectedRecordForCleanup.processing_status}</Tag>
                  </div>
                </div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
      




      {/* Uploads Table */}
      <AntCard className="upload-history" style={{ marginTop: '24px', textAlign: 'left' }}>
        <Row gutter={[16, 0]} justify="space-between" align="middle" style={{ marginBottom: '24px' }}>
          <Col>
            <Title level={3} style={{ margin: 0, fontWeight: 600 }}>
              Upload History
            </Title>
          </Col>
        </Row>
        <div className="crm-supplier-upload-file__table-container">
          <Table
            columns={columns}
            dataSource={uploadsData}
            loading={loadingUploads}
            rowKey="id"
            scroll={{ x: 'max-content' }}
            className="crm-search-download-file__summary-table"
            bordered
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total) => `Total ${total} uploads`,
            }}
          />
        </div>
      </AntCard>
    </div>
  );
};

export default UploadData;
