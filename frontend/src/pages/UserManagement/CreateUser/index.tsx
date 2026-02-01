import React, { useState, useEffect, useRef } from "react";
import { Typography, Input, Switch, Button, Alert, Row, Col, Form, DatePicker, Select } from "antd";
import { UserAddOutlined } from "@ant-design/icons";
import { Card, useNotification } from "../../../components";
import { USER_NOTIFICATIONS } from "../../../constants/notifications";
import axiosInstance from "../../../utils/axiosInstance";
import { useSelector } from "react-redux";
import type { RootState } from "../../../redux/store";
import { USER_ROLES } from "@common-library";
import "./index.scss";
import dayjs, { type Dayjs } from "dayjs";

const { Title } = Typography;
const { RangePicker } = DatePicker;

interface SupplierOption {
  id: number;
  name: string;
  email: string;
}

const CreateUser: React.FC = () => {
  const [form] = Form.useForm<{ email: string; status: boolean; subscriptionDateRange?: [Dayjs, Dayjs]; supplierId?: number }>();
  const [loading, setLoading] = useState(false);
  const [supplierSubscriptionDates, setSupplierSubscriptionDates] = useState<{ startDate?: string; endDate?: string } | null>(null);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const { show } = useNotification();
  const user = useSelector((state: RootState) => state.user);
  
  // Check if current user is a supplier (not super admin or admin)
  const normalizedRole = user.role?.toLowerCase() || '';
  const isSupplier = normalizedRole === "supplier";
  const isSuperAdmin = normalizedRole === "superadmin";

  // Prevent duplicate concurrent API calls (e.g., from React StrictMode in development)
  const suppliersFetchedRef = useRef(false);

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
          const supplierOptions: SupplierOption[] = response.data.data.map((item: Record<string, unknown>) => ({
            id: Number(item.id),
            name: String(item.name || item.email || ""),
            email: String(item.email || ""),
          }));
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

  // Fetch supplier's subscription dates on mount (only if current user is a supplier)
  useEffect(() => {
    if (!isSupplier) {
      // Super admin/admin can set any dates, no need to fetch supplier dates
      return;
    }

    const fetchSupplierDates = async () => {
      try {
        const userResponse = await axiosInstance.get("/auth/refresh", {
          withCredentials: true,
        });
        
        if (userResponse.data?.user?.id) {
          const supplierResponse = await axiosInstance.get(`/users/suppliers/${userResponse.data.user.id}`, {
            withCredentials: true,
          });
          
          if (supplierResponse.data) {
            setSupplierSubscriptionDates({
              startDate: supplierResponse.data.subscriptionStartDate,
              endDate: supplierResponse.data.subscriptionEndDate,
            });
          }
        }
      } catch {
        // Silently fail - supplier dates are optional for validation
        setSupplierSubscriptionDates(null);
      }
    };

    fetchSupplierDates();
  }, [isSupplier]);


  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      setLoading(true);
      
      const payload: Record<string, unknown> = {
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
        {
          withCredentials: true,
        }
      );

      if (response.data.success) {
        show(USER_NOTIFICATIONS.USER_CREATED(response.data.message, values.email));
        form.resetFields();
        form.setFieldsValue({ status: true });
        if (isSuperAdmin) {
          form.setFieldsValue({ supplierId: undefined });
        }
      } else {
        show(response.data);
      }
    } catch (err: unknown) {
      if (err && typeof err === "object" && "errorFields" in err) {
        // Form validation errors, don't show notification
        return;
      }
      
      if (err && typeof err === "object" && "response" in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data);
      } else {
        show(null);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="crm-create-user">
      <Title className="crm-create-user__main-title" level={3}>
        Create User
      </Title>
      <Card style={{ textAlign: "left" }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{ status: true }}
        >
          <Row gutter={[24, 24]}>
            <Col span={12}>
              <Form.Item
                label="Email Address"
                name="email"
                rules={[
                  { required: true, message: "Email is required" },
                  { type: "email", message: "Please enter a valid email address" },
                ]}
              >
                <Input
                  type="email"
                  placeholder="Enter user email address"
                  size="large"
                  className="crm-create-user__input"
                />
              </Form.Item>
            </Col>
            {isSuperAdmin && (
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
                  />
                </Form.Item>
              </Col>
            )}
            {!isSuperAdmin && (
              <Col span={12}>
                <Form.Item
                  label="Account Status"
                  name="status"
                  valuePropName="checked"
                >
                  <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
                </Form.Item>
              </Col>
            )}
            {isSuperAdmin && (
            <Col span={12}>
              <Form.Item
                label="Account Status"
                name="status"
                valuePropName="checked"
              >
                <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
              </Form.Item>
            </Col>
            )}
            <Col span={24}>
              <Form.Item
                label="Subscription Date Range"
                name="subscriptionDateRange"
                rules={[
                  {
                    required: true,
                    message: "Subscription date range is required",
                  },
                  {
                    validator(_, value) {
                      // First check if value exists and has 2 dates
                      if (!value || !Array.isArray(value) || value.length !== 2 || !value[0] || !value[1]) {
                        return Promise.resolve(); // Let required rule handle the error message
                      }
                      
                        const [startDate, endDate] = value;
                        
                        // Check start date constraints
                          const today = dayjs().startOf("day");
                          let minDate = today;
                          if (supplierSubscriptionDates?.startDate) {
                            const supplierStart = dayjs(supplierSubscriptionDates.startDate).startOf("day");
                            minDate = supplierStart.isAfter(today) ? supplierStart : today;
                          }
                          if (startDate.isBefore(minDate, "day")) {
                            return Promise.reject(new Error(`Start date cannot be before ${minDate.format("YYYY-MM-DD")}`));
                        }
                        
                        // Check end date constraints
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
                  size="large"
                  disabledDate={(current, info) => {
                    if (!current) return false;
                    
                    const from = info?.from as string | undefined;
                    
                    // When selecting start date
                    if (!from || from === "start") {
                      const today = dayjs().startOf("day");
                      let minDate = today;
                      if (supplierSubscriptionDates?.startDate) {
                        const supplierStart = dayjs(supplierSubscriptionDates.startDate).startOf("day");
                        minDate = supplierStart.isAfter(today) ? supplierStart : today;
                      }
                      return current.isBefore(minDate, "day");
                    }
                    
                    // When selecting end date
                    if (from === "end") {
                      const startDate = form.getFieldValue("subscriptionDateRange")?.[0] as Dayjs | undefined;
                      if (startDate && current.isBefore(startDate, "day")) {
                        return true;
                      }
                      if (supplierSubscriptionDates?.endDate) {
                        const supplierEnd = dayjs(supplierSubscriptionDates.endDate).startOf("day");
                        return current.isAfter(supplierEnd, "day");
                      }
                    }
                    
                    return false;
                  }}
                />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Alert
                message="User Permissions"
                description="This user will be created with 'VIEWER' role. They will only be able to view and download SKU data which are uploaded by you."
                type="info"
                showIcon
                className="crm-create-user__info-alert"
              />
            </Col>
            <Col span={24}>
              <div className="crm-create-user__actions">
                <Button
                  type="primary"
                  icon={<UserAddOutlined />}
                  size="large"
                  htmlType="submit"
                  loading={loading}
                  className="crm-create-user__submit-button"
                >
                  Create User
                </Button>
              </div>
            </Col>
          </Row>
        </Form>
      </Card>
    </div>
  );
};

export default CreateUser;
