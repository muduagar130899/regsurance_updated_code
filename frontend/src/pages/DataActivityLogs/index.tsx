import React, { useEffect, useState, useCallback } from "react";
import { Card, Table, Typography, Row, Col } from "antd";
import type { ColumnsType } from "antd/es/table";
import axiosInstance from "../../utils/axiosInstance";
import { formatDateTime } from "../../utils/dateFormatter";
import "./index.scss";

const { Title } = Typography;

interface DataActivity {
  id: number;
  user_id: number;
  user_activity_type: "UPLOAD" | "UPDATE" | "DOWNLOAD";
  created_at: string;
  user?: {
    id: number;
    name: string;
    email: string;
  };
}

const DataActivityLogs: React.FC = () => {
  const [activities, setActivities] = useState<DataActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
  });

  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true);
      const offset = (pagination.current - 1) * pagination.pageSize;
      const response = await axiosInstance.get("/logs/get-data-activity", {
        params: {
          limit: pagination.pageSize,
          offset,
        },
        withCredentials: true,
      });

      if (response.data.success) {
        setActivities(response.data.data || []);
        setTotal(response.data.total || 0);
      }
    } catch (error) {
      console.error("Error fetching data activity logs:", error);
    } finally {
      setLoading(false);
    }
  }, [pagination]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const handleTableChange = (paginationConfig: { current?: number; pageSize?: number }) => {
    setPagination({
      current: paginationConfig.current || pagination.current,
      pageSize: paginationConfig.pageSize || pagination.pageSize,
    });
  };

  const columns: ColumnsType<DataActivity> = [
    {
      title: "User",
      key: "user",
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{record.user?.name || "N/A"}</div>
          <div style={{ fontSize: "12px", color: "#6b7280" }}>{record.user?.email || "N/A"}</div>
        </div>
      ),
    },
    {
      title: "Activity Type",
      dataIndex: "user_activity_type",
      key: "user_activity_type",
      render: (type: string) => (
        <span className="crm-data-activity-logs__activity-type">
          {type}
        </span>
      ),
    },
    {
      title: "Date & Time",
      dataIndex: "created_at",
      key: "created_at",
      render: (date: string) => formatDateTime(date),
    },
  ];

  return (
    <div className="crm-data-activity-logs">
      <Card className="crm-data-activity-logs__card">
        <Row gutter={[0, 24]}>
          <Col span={24}>
            <Title className="crm-data-activity-logs__main-title" level={3}>
              Data Activity Logs
            </Title>
          </Col>
          <Col span={24}>
            <Table
              columns={columns}
              dataSource={activities}
              loading={loading}
              pagination={{
                current: pagination.current,
                pageSize: pagination.pageSize,
                total: total,
                showSizeChanger: true,
                showTotal: (total) => `Total ${total} activities`,
              }}
              onChange={handleTableChange}
              className="crm-data-activity-logs__table"
              bordered
              rowKey="id"
            />
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default DataActivityLogs;
