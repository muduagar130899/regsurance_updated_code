import React, { useCallback, useEffect, useState, useRef } from "react";
import {
  Typography,
  Table,
  Button,
  Space,
  Tag,
  Switch,
  Spin,
  Modal,
  Row,
  Col,
  Input,
  Form,
  message,
  Alert,
  DatePicker,
  Select,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { DeleteOutlined, SearchOutlined, SyncOutlined, PlusOutlined, EditOutlined, FileTextOutlined } from "@ant-design/icons";
import { Card, useNotification } from "../../../components";
import { USER_NOTIFICATIONS } from "../../../constants/notifications";
import axiosInstance from "../../../utils/axiosInstance";
import { useSelector } from "react-redux";
import type { RootState } from "../../../redux/store";
import "./index.scss";
import { formatDateTime } from "../../../utils/dateFormatter";
import { USER_ROLES, type UserRole } from "@common-library";
import type { RegsuranceUser } from "../../../types/regsurance-user";
import UserDetails from "./UserDetails";
import dayjs, { type Dayjs } from "dayjs";

const { Title } = Typography;
const { RangePicker } = DatePicker;

type StatusLabel = "active" | "inactive";

interface EndUserRecord {
  id: number;
  email: string;
  name: string;
  status: StatusLabel;
  role: string;
  createdAt: string;
  updatedAt: string;
  createdByUserId?: number | null;
  createdByEmail?: string | null;
  createdByName?: string | null;
  subscriptionStartDate?: string | null;
  subscriptionEndDate?: string | null;
}

interface ViewUsersProps {
  role?: UserRole;
}

interface ManagedUserRecord extends RegsuranceUser {
  createdAt?: string;
  updatedAt?: string;
  createdByUserId?: number | null;
  createdByEmail?: string | null;
  createdByName?: string | null;
}

const ROLE_LABELS: Record<UserRole, string> = {
  [USER_ROLES.SUPERADMIN]: "Admins",
  [USER_ROLES.SUPPLIER]: "Suppliers",
  [USER_ROLES.END_USER]: "End Users",
};

const getTitleLabel = (role: UserRole): string => ROLE_LABELS[role] ?? "Users";

const normalizeStatus = (value: unknown): StatusLabel => {
  if (typeof value === "string") {
    return value.trim().toLowerCase() === "active" ? "active" : "inactive";
  }

  if (typeof value === "number") {
    return Number(value) === 1 ? "active" : "inactive";
  }

  if (typeof value === "boolean") {
    return value ? "active" : "inactive";
  }

  return "inactive";
};

const EndUsersView: React.FC = () => {
  const [users, setUsers] = useState<EndUserRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [updatingStatusIds, setUpdatingStatusIds] = useState<number[]>([]);
  const [pendingStatusMap, setPendingStatusMap] = useState<Record<number, StatusLabel>>({});
  const [selectedUserForDeletion, setSelectedUserForDeletion] = useState<EndUserRecord | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [query, setQuery] = useState("");
  const [refreshToken, setRefreshToken] = useState(0);
  const { show } = useNotification();
  const [form] = Form.useForm<{ name: string; email: string; status: boolean; subscriptionDateRange?: [Dayjs, Dayjs]; supplierId?: number }>();
  const [supplierSubscriptionDates, setSupplierSubscriptionDates] = useState<{ startDate?: string; endDate?: string } | null>(null);
  const [isRangePickerDisabled, setIsRangePickerDisabled] = useState(false);
  const [isRangePickerOpen, setIsRangePickerOpen] = useState(false);
  const [suppliers, setSuppliers] = useState<Array<{ 
    id: number; 
    name: string; 
    email: string;
    subscriptionStartDate?: string;
    subscriptionEndDate?: string;
  }>>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const titleLabel = getTitleLabel(USER_ROLES.END_USER);
  const user = useSelector((state: RootState) => state.user);
  
  // Check if current user is a supplier (not super admin or admin)
  const normalizedRole = user.role?.toLowerCase() || '';
  const isSupplier = normalizedRole === "supplier";
  const isSuperAdmin = normalizedRole === "superadmin";

  // Prevent duplicate concurrent API calls (e.g., from React StrictMode in development)
  const fetchingRef = useRef(false);
  const suppliersFetchedRef = useRef(false);

  const fetchUsers = useCallback(async () => {
    // Prevent duplicate concurrent calls
    if (fetchingRef.current) {
      return;
    }

    fetchingRef.current = true;
    setLoading(true);
    try {
      const response = await axiosInstance.get("/users/end-users", {
          params: {
            page: currentPage,
            limit: pageSize,
            search: query || undefined,
          },
          withCredentials: true,
        });

        if (response.data.success) {
          const mapped = (response.data.data || []).map((item: Record<string, unknown>) => ({
            id: Number(item.id),
            email: String(item.email ?? ""),
            name: String(item.name ?? ""),
            status: normalizeStatus(item.status),
            role: String(item.role ?? USER_ROLES.END_USER),
            createdAt: String(item.createdAt ?? ""),
            updatedAt: String(item.updatedAt ?? ""),
            createdByUserId:
              typeof item.createdByUserId === "number"
                ? item.createdByUserId
                : item.createdByUserId
                ? Number(item.createdByUserId)
                : null,
            createdByEmail:
              typeof item.createdByEmail === "string" ? item.createdByEmail : null,
            createdByName:
              typeof item.createdByName === "string" ? item.createdByName : null,
            subscriptionStartDate:
              typeof item.subscriptionStartDate === "string" ? item.subscriptionStartDate : null,
            subscriptionEndDate:
              typeof item.subscriptionEndDate === "string" ? item.subscriptionEndDate : null,
          }));
          setUsers(mapped);
        setTotal(response.data.pagination?.totalUsers || 0);
      } else {
        show(response.data);
      }
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
      } else {
        show(null);
        }
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [currentPage, pageSize, query, show]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers, refreshToken]);

  // Fetch suppliers list for super admin
  useEffect(() => {
    if (!isSuperAdmin) {
      suppliersFetchedRef.current = false;
      return;
    }

    // Prevent duplicate concurrent API calls (e.g., from React StrictMode in development)
    if (suppliersFetchedRef.current) {
      return;
    }

    const fetchSuppliers = async () => {
      suppliersFetchedRef.current = true;
      setLoadingSuppliers(true);
      try {
        const response = await axiosInstance.post(
          `/users/managed-users?page=1&limit=1000`,
          {
            role: USER_ROLES.SUPPLIER,
          },
          {
            withCredentials: true,
          }
        );

        if (response.data?.success && Array.isArray(response.data.data)) {
          const supplierOptions = response.data.data
            .map((item: Record<string, unknown>) => {
              const id = item.id ? Number(item.id) : null;
              if (!id || isNaN(id)) {
                return null;
              }
              return {
                id,
                name: String(item.name || item.email || ""),
                email: String(item.email || ""),
                subscriptionStartDate: item.subscriptionStartDate ? String(item.subscriptionStartDate) : undefined,
                subscriptionEndDate: item.subscriptionEndDate ? String(item.subscriptionEndDate) : undefined,
              };
            })
            .filter((item: { id: number; name: string; email: string; subscriptionStartDate?: string; subscriptionEndDate?: string } | null): item is { id: number; name: string; email: string; subscriptionStartDate?: string; subscriptionEndDate?: string } => item !== null);
          setSuppliers(supplierOptions);
        }
      } catch {
        // Silently fail - suppliers list is optional
        setSuppliers([]);
        suppliersFetchedRef.current = false; // Allow retry on error
      } finally {
        setLoadingSuppliers(false);
      }
    };

    fetchSuppliers();
  }, [isSuperAdmin]);

  // Reset form and set supplier's subscription dates when modal opens
  useEffect(() => {
    if (isModalOpen) {
      // Reset form when modal opens
      form.resetFields();
      form.setFieldsValue({ status: true });
      if (isSuperAdmin) {
        form.setFieldValue("supplierId", undefined);
        setSupplierSubscriptionDates(null);
        setIsRangePickerDisabled(true);
      } else if (isSupplier) {
        // For suppliers, use subscription dates from Redux
        if (user.subscriptionStartDate && user.subscriptionEndDate) {
          setSupplierSubscriptionDates({
            startDate: user.subscriptionStartDate,
            endDate: user.subscriptionEndDate,
          });
        } else {
          setSupplierSubscriptionDates(null);
        }
        // Enable the range picker for suppliers
        setIsRangePickerDisabled(false);
      }
    } else {
      setSupplierSubscriptionDates(null);
      setIsRangePickerDisabled(isSupplier ? false : true);
    }
  }, [isModalOpen, isSupplier, isSuperAdmin, form, user.subscriptionStartDate, user.subscriptionEndDate]);

  // For super admin, no need to fetch supplier subscription dates
  // Super admins can set any subscription dates without constraints

  const handleStatusToggle = async (userId: number, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    setUpdatingStatusIds((prev) => (prev.includes(userId) ? prev : [...prev, userId]));
    setPendingStatusMap((prev) => ({
      ...prev,
      [userId]: newStatus,
    }));

    try {
      const response = await axiosInstance.patch(
        `/users/end-users/${userId}/status`,
        { status: newStatus },
        {
          withCredentials: true,
        }
      );

      if (response.data.success) {
        setUsers((prevUsers) =>
          prevUsers.map((user) =>
            user.id === userId ? { ...user, status: newStatus as StatusLabel } : user
          )
        );
        show(USER_NOTIFICATIONS.STATUS_UPDATED(
          response.data.message ||
            `User status has been ${newStatus === "active" ? "activated" : "deactivated"}`
        ));
      } else {
        show(response.data);
        setPendingStatusMap((prev) => {
          const updated = { ...prev };
          delete updated[userId];
          return updated;
        });
      }
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
      } else {
        show(null);
        }
      setPendingStatusMap((prev) => {
        const updated = { ...prev };
        delete updated[userId];
        return updated;
      });
    } finally {
      setUpdatingStatusIds((prev) => prev.filter((id) => id !== userId));
      setPendingStatusMap((prev) => {
        if (!(userId in prev)) {
          return prev;
        }

        const updated = { ...prev };
        delete updated[userId];
        return updated;
      });
    }
  };

  const handleDelete = async (userId: number) => {
    setDeletingUserId(userId);
    try {
      const response = await axiosInstance.delete(`/users/end-users/${userId}`, {
        withCredentials: true,
      });

      if (response.data.success) {
        setUsers((prevUsers) => prevUsers.filter((user) => user.id !== userId));
        show(USER_NOTIFICATIONS.USER_DELETED(response.data.message));
        setSelectedUserForDeletion(null);
      } else {
        show(response.data);
      }
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
      } else {
        show(null);
        }
    } finally {
      setDeletingUserId(null);
    }
  };

  const columns: ColumnsType<EndUserRecord> = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (name: string) => <Space>{name || "-"}</Space>,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      render: (email: string) => <Space>{email}</Space>,
    },
    {
      title: "Status", 
      dataIndex: "status",
      key: "status",
      render: (status: string, record: EndUserRecord) => (
        <div className="crm-view-users__status-toggle">
          <Switch
            checked={(pendingStatusMap[record.id] ?? status) === "active"}
            onChange={() => handleStatusToggle(record.id, status)}
            checkedChildren="Active"
            unCheckedChildren="Inactive"
            disabled={updatingStatusIds.includes(record.id)}
          />
          {updatingStatusIds.includes(record.id) && <Spin size="small" />}
        </div>
      ),
    },
    {
      title: "Created By",
      dataIndex: "createdByEmail",
      key: "createdByEmail",
      render: (_: unknown, record: EndUserRecord) => {
        if (record.createdByEmail) {
          return record.createdByEmail;
        }
        if (record.createdByUserId) {
          return `Supplier #${record.createdByUserId}`;
        }
        return "-";
      },
    },
    {
      title: "Created At",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) => formatDateTime(date),
    },
    {
      title: "Subscription Start Date",
      dataIndex: "subscriptionStartDate",
      key: "subscriptionStartDate",
      render: (date: string | null | undefined) => {
        if (!date) return "-";
        return dayjs(date).format("DD MMM YYYY");
      },
    },
    {
      title: "Subscription End Date",
      dataIndex: "subscriptionEndDate",
      key: "subscriptionEndDate",
      render: (date: string | null | undefined) => {
        if (!date) return "-";
        return dayjs(date).format("DD MMM YYYY");
      },
    },
    {
      title: "Actions",
      key: "actions",
      render: (_: unknown, record: EndUserRecord) => (
        <Space>
          <Button
            type="text"
            icon={<DeleteOutlined />}
            danger
            onClick={() => setSelectedUserForDeletion(record)}
            loading={deletingUserId === record.id}
            disabled={deletingUserId !== null && deletingUserId !== record.id}
          />
        </Space>
      ),
    },
  ];

  const handleSearch = () => {
    setCurrentPage(1);
    setQuery(searchTerm.trim());
  };

  const handleReset = () => {
    setSearchTerm("");
    setQuery("");
    setCurrentPage(1);
  };

  const handleCreateEndUser = async () => {
    try {
      const values = await form.validateFields();
      setIsCreating(true);
      
      const payload: Record<string, unknown> = {
        name: values.name?.trim() || undefined,
        email: values.email.trim(),
        status: values.status ? "active" : "inactive",
      };

      // Add supplier ID if super admin selected a supplier
      if (isSuperAdmin && values.supplierId) {
        payload.supplierId = values.supplierId;
      }

      // Add subscription dates if provided
      if (values.subscriptionDateRange && values.subscriptionDateRange.length === 2) {
        payload.subscriptionStartDate = values.subscriptionDateRange[0].format("YYYY-MM-DD");
        payload.subscriptionEndDate = values.subscriptionDateRange[1].format("YYYY-MM-DD");
      }

      const response = await axiosInstance.post(
        "/end-users/create-user",
        payload,
        { withCredentials: true }
      );

      if (response.data.success) {
        show(USER_NOTIFICATIONS.END_USER_CREATED(response.data.message));
        form.resetFields();
        setIsModalOpen(false);
        setCurrentPage(1);
        setSearchTerm("");
        setQuery("");
        setRefreshToken((prev) => prev + 1);
      } else {
        show(response.data);
      }
    } catch (err) {
      if (err && typeof err === "object" && "errorFields" in err) {
        return;
      }

      if (err && typeof err === "object" && "response" in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
      } else {
        show(null);
      }
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="crm-view-users crm-view-users--end-users">
      <Title className="crm-view-users__main-title" level={3}>
        View {titleLabel}
      </Title>
      
      
      <div className="crm-view-users__search-bar">
        <Input
          allowClear
          value={searchTerm}
          placeholder={`Search ${titleLabel.toLowerCase()}...`}
          prefix={<SearchOutlined className="crm-view-users__search-icon" />}
          onChange={(event) => setSearchTerm(event.target.value)}
          onPressEnter={handleSearch}
          className="crm-view-users__search-input"
        />
        <div className="crm-view-users__controls-actions">
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={handleSearch}
            disabled={loading}
            className="crm-view-users__btn-search"
          >
            Search
          </Button>
          <Button
            icon={<SyncOutlined />}
            onClick={handleReset}
            disabled={loading && !searchTerm}
            className="crm-view-users__btn-reset"
          >
            Reset
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsModalOpen(true)}
            className="crm-view-users__btn-add"
          >
            Add End User
          </Button>
        </div>
      </div>


      <Card className="crm-view-users__table-card">
        <Table
          columns={columns}
          dataSource={users}
          loading={loading}
          rowKey="id"
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: (
              <div className="crm-view-users__empty-state">
                <FileTextOutlined className="crm-view-users__empty-icon" />
                <span className="crm-view-users__empty-text">No data</span>
              </div>
            ),
          }}
          pagination={{
            current: currentPage,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (totalUsers) => `Total ${totalUsers} users`,
            onChange: (page, newPageSize) => {
              setCurrentPage(page);
              setPageSize(newPageSize || 10);
            },
            onShowSizeChange: (_current, size) => {
              setCurrentPage(1);
              setPageSize(size);
            },
          }}
          className="crm-view-users__table"
        />
      </Card>
      
      <Modal
        title="Create End User"
        open={isModalOpen}
        onCancel={() => {
          if (isCreating) {
            return;
          }
          setIsModalOpen(false);
        }}
        onOk={handleCreateEndUser}
        okText="Create"
        confirmLoading={isCreating}
        destroyOnHidden
        width={800}
        className="crm-view-users__create-user-modal"
      >
        <Form
          layout="vertical"
          form={form}
          initialValues={{ status: true }}
        >
          <Row gutter={[16, 0]}>
            <Col span={12}>
              <Form.Item
                label="Name"
                name="name"
                rules={[
                  { required: true, message: "Name is required" },
                  { min: 2, message: "Name must be at least 2 characters long" },
                ]}
              >
                <Input placeholder="Enter full name" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Email"
                name="email"
                rules={[
                  { required: true, message: "Email is required" },
                  { type: "email", message: "Please enter a valid email" },
                ]}
              >
                <Input placeholder="Enter email address" />
              </Form.Item>
            </Col>
          </Row>
          {isSuperAdmin && (
            <Row gutter={[16, 0]}>
              <Col span={12}>
                <Form.Item
                  label="Supplier"
                  name="supplierId"
                  rules={[
                    { required: true, message: "Please select a supplier" },
                  ]}
                >
                  <Select
                    placeholder="Select a supplier"
                    size="large"
                    loading={loadingSuppliers}
                    showSearch
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                    }
                    options={suppliers.map((supplier) => ({
                      value: supplier.id,
                      label: `${supplier.name} (${supplier.email})`,
                    }))}
                    onChange={(supplierId) => {
                      // Find the selected supplier and set their subscription dates
                      const selectedSupplier = suppliers.find((s) => s.id === supplierId);
                      if (selectedSupplier?.subscriptionStartDate && selectedSupplier?.subscriptionEndDate) {
                        setSupplierSubscriptionDates({
                          startDate: selectedSupplier.subscriptionStartDate,
                          endDate: selectedSupplier.subscriptionEndDate,
                        });
                        setIsRangePickerDisabled(false);
                      } else {
                        setSupplierSubscriptionDates(null);
                        setIsRangePickerDisabled(true);
                      }
                      // Clear the subscription date range when supplier changes
                      form.setFieldValue("subscriptionDateRange", null);
                    }}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Subscription Date Range"
                  name="subscriptionDateRange"
                  rules={[
                    {
                      validator(_, value) {
                        // If no value provided, it's optional - allow it
                        if (!value || !Array.isArray(value) || value.length !== 2 || !value[0] || !value[1]) {
                          return Promise.resolve();
                        }
                        
                        const [startDate, endDate] = value;
                        
                        // Check start date constraints - must be within supplier's subscription range
                        if (supplierSubscriptionDates?.startDate) {
                          const supplierStart = dayjs(supplierSubscriptionDates.startDate).startOf("day");
                          if (startDate.isBefore(supplierStart, "day")) {
                            return Promise.reject(new Error(`Start date cannot be before ${supplierStart.format("YYYY-MM-DD")}`));
                          }
                        }
                        
                        // Check end date constraints - must be within supplier's subscription range
                        if (endDate.isBefore(startDate, "day")) {
                          return Promise.reject(new Error("End date must be after or equal to start date"));
                        }
                        if (supplierSubscriptionDates?.endDate) {
                          const supplierEnd = dayjs(supplierSubscriptionDates.endDate).startOf("day");
                          if (endDate.isAfter(supplierEnd, "day")) {
                            return Promise.reject(new Error(`End date cannot be after ${supplierEnd.format("YYYY-MM-DD")}`));
                          }
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <RangePicker
                    style={{ width: "100%" }}
                    format="YYYY-MM-DD"
                    placeholder={["Select start date", "Select end date"]}
                    allowClear
                    disabled={isRangePickerDisabled}
                    open={isRangePickerOpen}
                    onOpenChange={(open) => {
                      setIsRangePickerOpen(open);
                    }}
                    onChange={(dates) => {
                      // Close the picker when both dates are selected
                      if (dates && Array.isArray(dates) && dates.length === 2 && dates[0] && dates[1]) {
                        setIsRangePickerOpen(false);
                      }
                    }}
                    disabledDate={(current, info) => {
                      if (!current) return false;
                      
                      // If no supplier subscription dates, disable all dates
                      if (!supplierSubscriptionDates || !supplierSubscriptionDates.startDate || !supplierSubscriptionDates.endDate) {
                        return true;
                      }
                      
                      const from = info?.from as string | undefined;
                      const supplierStart = dayjs(supplierSubscriptionDates.startDate).startOf("day");
                      const supplierEnd = dayjs(supplierSubscriptionDates.endDate).startOf("day");
                      
                      // Always disable dates outside supplier's subscription range
                      if (current.isBefore(supplierStart, "day") || current.isAfter(supplierEnd, "day")) {
                        return true;
                      }
                      
                      // When selecting end date, also disable dates before the selected start date
                      if (from === "end") {
                        // Get start date from form field value
                        const formValue = form.getFieldValue("subscriptionDateRange");
                        const startDate = formValue?.[0] as Dayjs | undefined;
                        
                        // Disable dates before selected start date (if start date is already selected)
                        if (startDate && current.isBefore(startDate, "day")) {
                          return true;
                        }
                      }
                      
                      return false;
                    }}
                  />
                </Form.Item>
                {supplierSubscriptionDates?.startDate && supplierSubscriptionDates?.endDate && (
                  <Form.Item className="crm-view-users__info-alert">
                    {`Please select a date range within your subscription period (${dayjs(supplierSubscriptionDates.startDate).format("YYYY-MM-DD")} to ${dayjs(supplierSubscriptionDates.endDate).format("YYYY-MM-DD")}). If not specified, supplier's subscription dates will automatically be applied to the end user you add.`}
                  </Form.Item>
                )}
              </Col>
            </Row>
          )}
          {!isSuperAdmin && (
            <Row gutter={[16, 0]}>
              <Col span={12}>
                <Form.Item
                  label="Subscription Date Range"
                  name="subscriptionDateRange"
                  rules={[
                    {
                      validator(_, value) {
                        // If no value provided, it's optional - allow it
                        if (!value || !Array.isArray(value) || value.length !== 2 || !value[0] || !value[1]) {
                          return Promise.resolve();
                        }
                        
                        const [startDate, endDate] = value;
                        
                        // For suppliers, validate against their subscription dates from Redux
                        if (isSupplier && supplierSubscriptionDates) {
                          // Check start date constraints - must be within supplier's subscription range
                          if (supplierSubscriptionDates.startDate) {
                            const supplierStart = dayjs(supplierSubscriptionDates.startDate).startOf("day");
                            if (startDate.isBefore(supplierStart, "day")) {
                              return Promise.reject(new Error(`Start date cannot be before ${supplierStart.format("YYYY-MM-DD")}`));
                            }
                          }
                          
                          // Check end date constraints - must be within supplier's subscription range
                          if (endDate.isBefore(startDate, "day")) {
                            return Promise.reject(new Error("End date must be after or equal to start date"));
                          }
                          if (supplierSubscriptionDates.endDate) {
                            const supplierEnd = dayjs(supplierSubscriptionDates.endDate).startOf("day");
                            if (endDate.isAfter(supplierEnd, "day")) {
                              return Promise.reject(new Error(`End date cannot be after ${supplierEnd.format("YYYY-MM-DD")}`));
                            }
                          }
                        } else {
                          // For non-suppliers, just check that end date is after start date
                          if (endDate.isBefore(startDate, "day")) {
                            return Promise.reject(new Error("End date must be after or equal to start date"));
                          }
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <RangePicker
                    style={{ width: "100%" }}
                    format="YYYY-MM-DD"
                    placeholder={["Select start date", "Select end date"]}
                    allowClear
                    disabled={isRangePickerDisabled}
                    open={isRangePickerOpen}
                    onOpenChange={(open) => {
                      setIsRangePickerOpen(open);
                    }}
                    onChange={(dates) => {
                      // Close the picker when both dates are selected
                      if (dates && Array.isArray(dates) && dates.length === 2 && dates[0] && dates[1]) {
                        setIsRangePickerOpen(false);
                      }
                    }}
                    disabledDate={(current, info) => {
                      if (!current) return false;
                      
                      // For suppliers, use subscription dates from Redux (via supplierSubscriptionDates state)
                      if (isSupplier) {
                        // If no supplier subscription dates, disable all dates
                        if (!supplierSubscriptionDates || !supplierSubscriptionDates.startDate || !supplierSubscriptionDates.endDate) {
                          return true;
                        }
                        
                        const from = info?.from as string | undefined;
                        const supplierStart = dayjs(supplierSubscriptionDates.startDate).startOf("day");
                        const supplierEnd = dayjs(supplierSubscriptionDates.endDate).startOf("day");
                        
                        // Always disable dates outside supplier's subscription range
                        if (current.isBefore(supplierStart, "day") || current.isAfter(supplierEnd, "day")) {
                          return true;
                        }
                        
                        // When selecting end date, also disable dates before the selected start date
                        if (from === "end") {
                          // Get start date from form field value
                          const formValue = form.getFieldValue("subscriptionDateRange");
                          const startDate = formValue?.[0] as Dayjs | undefined;
                          
                          // Disable dates before selected start date (if start date is already selected)
                          if (startDate && current.isBefore(startDate, "day")) {
                            return true;
                          }
                        }
                      } else {
                        // For non-suppliers, disable past dates
                        const today = dayjs().startOf("day");
                        return current.isBefore(today, "day");
                      }
                      
                      return false;
                    }}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                {isSupplier && supplierSubscriptionDates?.startDate && supplierSubscriptionDates?.endDate && (
                    <Form.Item className="crm-view-users__info-alert">
                      {`Please select a date range within your subscription period (${dayjs(supplierSubscriptionDates.startDate).format("YYYY-MM-DD")} to ${dayjs(supplierSubscriptionDates.endDate).format("YYYY-MM-DD")}). If not specified, your subscription dates will automatically be applied to the end user you add.`}
                    </Form.Item>
                  )}
              </Col>
            </Row>
          )}
          <Row gutter={[16, 0]}>
            <Col span={12}>
              <Form.Item
                label="Status"
                name="status"
                valuePropName="checked"
              >
                <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item>
            <Alert
              message="User Permissions"
              description="This user will be created with 'VIEWER' role. They will only be able to view and download SKU data which are uploaded by you."
              type="info"
              showIcon
              className="crm-view-users__info-alert"
            />
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title="Confirm Delete User"
        open={!!selectedUserForDeletion}
        centered
        onCancel={() => {
          if (deletingUserId !== null) {
            return;
          }
          setSelectedUserForDeletion(null);
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => setSelectedUserForDeletion(null)}
            disabled={deletingUserId !== null}
          >
            Cancel
          </Button>,
          <Button
            key="delete"
            type="primary"
            danger
            loading={
              selectedUserForDeletion ? deletingUserId === selectedUserForDeletion.id : false
            }
            onClick={() => {
              if (selectedUserForDeletion) {
                handleDelete(selectedUserForDeletion.id);
              }
            }}
          >
            Delete User
          </Button>,
        ]}
      >
        {selectedUserForDeletion && (
          <div className="crm-view-users__delete-modal-content">
            <Row gutter={[0, 16]}>
              <Col span={24}>
                <Typography.Paragraph>
                  This user is about to be deleted. Are you sure you want to continue?
                </Typography.Paragraph>
              </Col>
              <Col span={24}>
                <div className="crm-view-users__delete-details">
                  <div className="crm-view-users__delete-details-item">
                    <span className="crm-view-users__delete-details-value">
                      {selectedUserForDeletion.email}
                    </span>
                  </div>
                </div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
};

interface ManagedUsersViewProps {
  role: UserRole;
}

const ManagedUsersView: React.FC<ManagedUsersViewProps> = ({ role }) => {
  const [users, setUsers] = useState<ManagedUserRecord[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<RegsuranceUser | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const canCreate = role !== USER_ROLES.SUPERADMIN;
  const canToggleStatus = role === USER_ROLES.SUPPLIER;
  const [updatingStatusIds, setUpdatingStatusIds] = useState<string[]>([]);
  const [pendingStatusMap, setPendingStatusMap] = useState<Record<string, StatusLabel>>({});

  const titleLabel = getTitleLabel(role);
  const singularTitle = titleLabel.endsWith("s") ? titleLabel.slice(0, -1) : titleLabel;

  // Prevent duplicate concurrent API calls (e.g., from React StrictMode in development)
  const fetchingRef = useRef(false);
  const supplierFormRef = React.useRef<{ submit: () => void }>(null);

  const fetchUsers = useCallback(async () => {
    // Prevent duplicate concurrent calls
    if (fetchingRef.current) {
      return;
    }

    fetchingRef.current = true;
    try {
      setLoading(true);
      const response = await axiosInstance.post(
        `/users/managed-users?page=${currentPage}&limit=${pageSize}`,
        {
          role,
          search: query || undefined,
        },
        {
          withCredentials: true,
        }
      );

      const payload = response.data?.success && Array.isArray(response.data.data)
        ? response.data.data
        : Array.isArray(response.data)
        ? response.data
        : [];
      
      // Update pagination state if available
      if (response.data?.pagination) {
        setTotal(response.data.pagination.totalUsers || 0);
      }
      
      const normalized = payload.map((item: Record<string, unknown>, index: number) => {
        const createdBy = (item as Record<string, unknown>).createdBy as
          | Record<string, unknown>
          | null
          | undefined;

        const createdByUserId =
          typeof item.createdByUserId === "number"
            ? item.createdByUserId
            : item.createdByUserId
            ? Number(item.createdByUserId)
            : typeof createdBy?.id === "number"
            ? Number(createdBy.id)
            : null;

        const createdByEmail =
          typeof createdBy?.email === "string"
            ? createdBy.email
            : typeof item.createdByEmail === "string"
            ? item.createdByEmail
            : null;

        const createdByName =
          typeof createdBy?.name === "string"
            ? createdBy.name
            : typeof item.createdByName === "string"
            ? item.createdByName
            : null;

        const rawRole =
          typeof item.role === "string"
            ? item.role
            : typeof (item as Record<string, unknown>).userRole === "object" &&
              (item as { userRole?: { role?: string } }).userRole?.role
            ? (item as { userRole?: { role?: string } }).userRole?.role
            : null;

        return {
          id: String(item.id ?? `user-${index}`),
          name: String(item.name ?? ""),
          email: String(item.email ?? ""),
          role: rawRole,
          status: normalizeStatus(item.status),
          createdAt: item.createdAt ? String(item.createdAt) : undefined,
          updatedAt: item.updatedAt ? String(item.updatedAt) : undefined,
          createdByUserId,
          createdByEmail,
          createdByName,
        };
      });
      setUsers(normalized);
    } catch (err) {
      console.error("Failed to fetch users", err);
      message.error("Failed to fetch users");
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [role, query, currentPage, pageSize]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSupplierStatusToggle = async (record: ManagedUserRecord) => {
    const currentStatus = pendingStatusMap[record.id] ?? record.status ?? "inactive";
    const newStatus: StatusLabel = currentStatus === "active" ? "inactive" : "active";
    setUpdatingStatusIds((prev) => (prev.includes(record.id) ? prev : [...prev, record.id]));
    setPendingStatusMap((prev) => ({
      ...prev,
      [record.id]: newStatus,
    }));

    try {
      await axiosInstance.put(
        `/users/suppliers/${record.id}`,
        {
          name: record.name,
          email: record.email,
          status: newStatus,
        },
        {
          withCredentials: true,
        }
      );
      setUsers((prev) =>
        prev.map((user) => (user.id === record.id ? { ...user, status: newStatus } : user))
      );
      setPendingStatusMap((prev) => {
        const updated = { ...prev };
        delete updated[record.id];
        return updated;
      });
      message.success(`Supplier status ${newStatus === "active" ? "activated" : "deactivated"}`);
    } catch (err) {
      console.error("Failed to update supplier status", err);
      message.error("Failed to update supplier status");
      setPendingStatusMap((prev) => {
        const updated = { ...prev };
        delete updated[record.id];
        return updated;
      });
    } finally {
      setUpdatingStatusIds((prev) => prev.filter((id) => id !== record.id));
    }
  };

  const supplierColumns: ColumnsType<ManagedUserRecord> = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (name: string) => <Space>{name || "-"}</Space>,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      render: (email: string) => <Space>{email}</Space>,
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (_: unknown, record: ManagedUserRecord) => (
        <Tag color="blue">{(record.role || USER_ROLES.SUPPLIER).toUpperCase()}</Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (_: unknown, record: ManagedUserRecord) => {
        const pendingStatus = pendingStatusMap[record.id] ?? record.status;
        const isUpdating = updatingStatusIds.includes(record.id);
        return (
          <div className="crm-view-users__status-toggle">
            <Switch
              checked={pendingStatus === "active"}
              onChange={() => handleSupplierStatusToggle(record)}
              checkedChildren="Active"
              unCheckedChildren="Inactive"
              disabled={isUpdating}
            />
            {isUpdating && <Spin size="small" />}
          </div>
        );
      },
    },
    {
      title: "Created By",
      dataIndex: "createdByEmail",
      key: "createdByEmail",
      render: (_: unknown, record: ManagedUserRecord) => {
        if (record.createdByEmail) {
          return record.createdByEmail;
        }
        if (record.createdByUserId) {
          return `Supplier #${record.createdByUserId}`;
        }
        return "-";
      },
    },
    {
      title: "Created At",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date?: string) => (date ? formatDateTime(date) : "-"),
    },
    {
      title: "Actions",
      key: "actions",
      width: 140,
      render: (_: unknown, record: ManagedUserRecord) => (
        <Space>
          <Button
            type="text" 
            icon={<EditOutlined />}
            onClick={() => {
              setSelectedUser(record);
              setIsModalOpen(true);
            }}
            aria-label={`Edit ${record.name}`}
          />
          {role !== USER_ROLES.SUPERADMIN && (
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() => {
                setSelectedUser(record);
                setIsDeleteModalOpen(true);
              }}
              aria-label={`Delete ${record.name}`}
            />
          )}
        </Space>
      ),
    },
  ];

  const defaultColumns: ColumnsType<ManagedUserRecord> = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (_: unknown, record: ManagedUserRecord) => (
        <Tag color="blue">{(record.role || role).toUpperCase()}</Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (_: unknown, record: ManagedUserRecord) => {
        const normalized = normalizeStatus(record.status);
        return (
          <Tag color={normalized === "active" ? "green" : "red"}>
            {normalized.charAt(0).toUpperCase() + normalized.slice(1)}
          </Tag>
        );
      },
    },
    ...(role === USER_ROLES.SUPERADMIN
      ? [
          {
            title: "Created At",
            dataIndex: "createdAt",
            key: "createdAt",
            render: (date?: string) => (date ? formatDateTime(date) : "-"),
          },
        ]
      : [
          {
            title: "Created By",
            dataIndex: "createdByEmail",
            key: "createdByEmail",
            render: (_: unknown, record: ManagedUserRecord) => {
              if (record.createdByEmail) {
                return record.createdByEmail;
              }
              if (record.createdByUserId) {
                return `Supplier #${record.createdByUserId}`;
              }
              return "-";
            },
          },
          {
            title: "Created At",
            dataIndex: "createdAt",
            key: "createdAt",
            render: (date?: string) => (date ? formatDateTime(date) : "-"),
          },
        ]),
    {
      title: "Actions",
      key: "actions",
      width: 100,
      render: (_: unknown, record: ManagedUserRecord) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined style={{ color: "#faad14" }} />}
            onClick={() => {
              setSelectedUser(record);
              setIsModalOpen(true);
            }}
            aria-label={`Edit ${record.name}`}
          />
        </Space>
      ),
    },
  ];

  const columns = canToggleStatus ? supplierColumns : defaultColumns;

  const handleSearch = () => {
    setQuery(searchTerm.trim());
    setCurrentPage(1);
  };

  const handleReset = () => {
    setSearchTerm("");
    setQuery("");
    setCurrentPage(1);
  };

  return (
    <div className="crm-view-users">
      <Title className="crm-view-users__main-title" level={3}>
        View {titleLabel}
      </Title>
      <Card>
        <div className="crm-view-users__controls">
          <Row gutter={[16, 16]} align="middle" className="crm-view-users__controls-row">
            <Col xs={24} md={12} lg={10}>
              <Input
                allowClear
                value={searchTerm}
                placeholder={`Search ${titleLabel.toLowerCase()}...`}
                prefix={<SearchOutlined />}
                onChange={(event) => setSearchTerm(event.target.value)}
                onPressEnter={handleSearch}
              />
            </Col>
            <Col xs={24} md={12} lg={14}>
              <Space wrap className="crm-view-users__controls-actions">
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
                {canCreate && (
                  <Button
                    type="primary"
                    onClick={() => {
                      setSelectedUser(null);
                      setIsModalOpen(true);
                    }}
                  >
                    Add {singularTitle}
                  </Button>
                )}
              </Space>
            </Col>
          </Row>
        </div>


        <Table
          columns={columns}
          dataSource={users}
          loading={loading}
          rowKey="id"
          scroll={{ x: 'max-content' }}
          pagination={{
            current: currentPage,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (totalUsers) => `Total ${totalUsers} users`,
            onChange: (page, newPageSize) => {
              setCurrentPage(page);
              setPageSize(newPageSize || 10);
            },
            onShowSizeChange: (_current, size) => {
              setCurrentPage(1);
              setPageSize(size);
            },
          }}
          className="crm-view-users__table"
        />
      </Card>

      <Modal
        title={selectedUser ? `Edit ${singularTitle}` : `Create ${singularTitle}`}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          setSelectedUser(null);
        }}
        onOk={() => {
          // Trigger form submission via ref
          if (supplierFormRef.current) {
            supplierFormRef.current.submit();
          }
        }}
        okText={selectedUser ? "Update" : "Create"}
        cancelText="Cancel"
        centered
        destroyOnHidden
        width={800}
        className="crm-view-users__create-supplier-modal"
      >
        <UserDetails
          role={role}
          user={selectedUser}
          formRef={supplierFormRef}
          onSuccess={() => {
            setIsModalOpen(false);
            setSelectedUser(null);
            fetchUsers();
          }}
          onCancel={() => {
            setIsModalOpen(false);
            setSelectedUser(null);
          }}
        />
      </Modal>

      <Modal
        title={`Confirm Delete ${singularTitle}`}
        open={isDeleteModalOpen}
        onCancel={() => {
          if (loading) {
            return;
          }
          setIsDeleteModalOpen(false);
          setSelectedUser(null);
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setIsDeleteModalOpen(false);
              setSelectedUser(null);
            }}
            disabled={loading}
          >
            Cancel
          </Button>,
        ]}
        centered
      >
        <Typography.Paragraph>
          WIP: Deleting this supplier will permanently remove all related data, including their end
          users, uploads, and version history. Proceed only if you understand this impact.
        </Typography.Paragraph>
      </Modal>
    </div>
  );
};

const ViewUsers: React.FC<ViewUsersProps> = ({ role = USER_ROLES.END_USER }) => {
  if (role === USER_ROLES.END_USER) {
    return <EndUsersView />;
  }

  return <ManagedUsersView role={role} />;
};

export default ViewUsers;
