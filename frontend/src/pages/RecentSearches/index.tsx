import React, { useEffect, useState, useRef } from "react";
import { Card, Table, Typography, Row, Col } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useSelector } from "react-redux";
import type { RootState } from "../../redux/store";
import axiosInstance from "../../utils/axiosInstance";
import { formatDateTime } from "../../utils/dateFormatter";
import { PATH_DASHBOARD } from "../../constants/routes";
import "./index.scss";

const { Title } = Typography;

interface RecentSearch { 
  id: number;
  search_type: "SINGLE" | "MULTIPLE";
  search_string: string;
  created_at: string;
}

const RecentSearches: React.FC = () => {
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useSelector((state: RootState) => state.user);

  // Prevent duplicate concurrent API calls (e.g., from React StrictMode in development)
  const fetchingRef = useRef(false);

  useEffect(() => {
    // Prevent duplicate concurrent calls
    if (fetchingRef.current) {
      return;
    }

    fetchRecentSearches();
  }, [user?.id]);

  const fetchRecentSearches = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    fetchingRef.current = true;
    try {
      setLoading(true);
      const response = await axiosInstance.get("/data/recent-searches", {
        withCredentials: true,
      });

      if (response.data.success) {
        setRecentSearches(response.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching recent searches:", error);
      fetchingRef.current = false; // Allow retry on error
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  };

  const handleSearchClick = (searchString: string, e: React.MouseEvent) => {
    e.preventDefault();
    // Open in new tab with search string and identifier to prevent duplicate saves
    const url = `${window.location.origin}${PATH_DASHBOARD.SearchDownloadData}?string=${encodeURIComponent(searchString)}&from=recent-searches`;
    window.open(url, '_blank');
  };

  const columns: ColumnsType<RecentSearch> = [
    {
      title: "Product SKU(s)",
      dataIndex: "search_string",
      key: "search_string",
      render: (text: string) => (
        <a
          href={`${PATH_DASHBOARD.SearchDownloadData}?string=${encodeURIComponent(text)}&from=recent-searches`}
          onClick={(e) => handleSearchClick(text, e)}
          target="_blank"
          rel="noopener noreferrer"
          className="crm-recent-searches__search-link"
        >
          {text}
        </a>
      ),
    },
    {
      title: "Search Type",
      dataIndex: "search_type",
      key: "search_type",
      render: (type: string) => (
        <span className="crm-recent-searches__search-type">
          {type === "SINGLE" ? "Single SKU" : "Multiple SKUs"}
        </span>
      ),
    },
    {
      title: "Searched At",
      dataIndex: "created_at",
      key: "created_at",
      render: (date: string) => formatDateTime(date),
    },
  ];

  return (
    <div className="crm-recent-searches">
      <Title className="crm-recent-searches__main-title" level={3}>
        Recent Searches
      </Title>
      <Card className="crm-recent-searches__card">
        <Row gutter={[0, 24]}>
          <Col span={24}>
            <Table
              columns={columns}
              dataSource={recentSearches}
              loading={loading}
              pagination={false}
              scroll={{ x: 'max-content' }}
              className="crm-recent-searches__table"
              bordered
              rowKey="id"
            />
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default RecentSearches;

