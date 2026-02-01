import { useEffect, useMemo, useState, useRef } from "react";
import { Button, Card, Col, Input, Row, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { SearchOutlined, SyncOutlined } from "@ant-design/icons";
import axiosInstance from "../../utils/axiosInstance";
import { formatDateTime } from "../../utils/dateFormatter";
import { useNotification } from "../../components";
import "./index.scss";

const { Title } = Typography;

interface DocumentRecord {
  id: number;
  documentKey: string;
  originalName: string | null;
  status: string;
  uploadedAt: string;
  uploadedBy: {
    id: number;
    name: string;
    email: string;
  } | null;
}

export const Documents = () => {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [query, setQuery] = useState("");
  const { show } = useNotification();

  // Prevent duplicate concurrent API calls (e.g., from React StrictMode in development)
  const fetchingRef = useRef(false);

  useEffect(() => {
    // Prevent duplicate concurrent calls
    if (fetchingRef.current) {
      return;
    }

    const fetchDocuments = async () => {
      fetchingRef.current = true;
      setLoading(true);
      try {
        const response = await axiosInstance.get("/documents/all-uploads", {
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
                  originalName:
                    typeof item.originalName === "string" && item.originalName.trim().length > 0
                      ? item.originalName
                      : null,
                  status: String(item.status ?? "unknown"),
                  uploadedAt: String(item.uploadedAt ?? new Date().toISOString()),
                  uploadedBy,
                } satisfies DocumentRecord;
              })
            : [];
          setDocuments(records);
        } else {
          show(response.data);
        }
      } catch (fetchError) {
        console.error("Failed to fetch documents", fetchError);
        if (fetchError && typeof fetchError === 'object' && 'response' in fetchError) {
          const axiosError = fetchError as { response?: { data?: unknown } };
          show(axiosError.response?.data);
        } else {
          show(null);
        }
        fetchingRef.current = false; // Allow retry on error
      } finally {
        setLoading(false);
        fetchingRef.current = false;
      }
    };

    fetchDocuments();
  }, [show]);

  const filteredDocuments = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return documents;
    }

    return documents.filter((doc) => {
      const uploaderValues = doc.uploadedBy
        ? [doc.uploadedBy.name, doc.uploadedBy.email]
        : [];
      return [
        doc.documentKey,
        doc.originalName ?? "",
        ...uploaderValues,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [documents, query]);

  const handleSearch = () => {
    setQuery(searchTerm);
  };

  const handleReset = () => {
    setSearchTerm("");
    setQuery("");
  };

  const columns: ColumnsType<DocumentRecord> = useMemo(
    () => [
    {
        title: "Document Key",
        dataIndex: "documentKey",
        key: "documentKey",
    },
    {
        title: "Original Name",
        dataIndex: "originalName",
        key: "originalName",
        render: (value: string | null) => value || "—",
      },
      {
        title: "Status",
        dataIndex: "status",
        key: "status",
        render: (status: string) => {
          const statusUpper = status.toUpperCase();
          let color = "blue"; // Default for PROCESSING
          if (statusUpper === "COMPLETED") {
            color = "green";
          } else if (statusUpper === "FAILED") {
            color = "red";
          }
          
          // Format status for display
          const displayStatus = statusUpper === "COMPLETED" 
            ? "Email Sent" 
            : status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
          
          return <Tag color={color}>{displayStatus}</Tag>;
        },
      },
      {
        title: "Uploaded By",
        dataIndex: "uploadedBy",
        key: "uploadedBy",
        render: (value: DocumentRecord["uploadedBy"]) => {
          if (!value) {
            return "-";
          }
          return `${value.name || value.email || "User"}`;
        },
      },
      {
        title: "Uploaded At",
        dataIndex: "uploadedAt",
        key: "uploadedAt",
        render: (date: string) => formatDateTime(date),
    },
    ],
    []
  );

  return (
    <div className="crm-documents">
      <Title className="crm-documents__main-title" level={3}>
        Documents
      </Title>
      <Card>
        <div className="crm-documents__controls">
          <Row gutter={[16, 16]} align="middle" className="crm-documents__controls-row">
            <Col xs={24} md={12} lg={10}>
              <Input
                allowClear
                value={searchTerm}
                placeholder="Search documents..."
                prefix={<SearchOutlined />}
                onChange={(event) => setSearchTerm(event.target.value)}
                onPressEnter={handleSearch}
              />
            </Col>
            <Col xs={24} md={12} lg={14}>
              <Space wrap className="crm-documents__controls-actions">
                <Button icon={<SearchOutlined />} onClick={handleSearch} disabled={loading}>
                  Search
                </Button>
                <Button
                  icon={<SyncOutlined />}
                  onClick={handleReset}
                  disabled={loading && !searchTerm}
                >
                  Reset
                </Button>
              </Space>
            </Col>
          </Row>
        </div>
        <Table
          columns={columns}
          dataSource={filteredDocuments}
          loading={loading}
          rowKey="id"
          size="small"
          scroll={{ x: 'max-content' }}
          className="crm-view-users__table"
        />
      </Card>
    </div>
  );
};
