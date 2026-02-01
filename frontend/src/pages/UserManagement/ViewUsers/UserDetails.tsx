import { Form, Input, Switch, DatePicker, Row, Col, Alert } from "antd";
import React, { useEffect } from "react";
import { USER_ROLES } from "@common-library";
import type { RegsuranceUser } from "../../../types/regsurance-user";
import axiosInstance from "../../../utils/axiosInstance";
import { useNotification } from "../../../components";
import { USER_NOTIFICATIONS } from "../../../constants/notifications";
import dayjs, { type Dayjs } from "dayjs";

const { RangePicker } = DatePicker;

type AllowedRole =
  | typeof USER_ROLES.SUPERADMIN
  | typeof USER_ROLES.SUPPLIER
  | typeof USER_ROLES.END_USER;

interface UserDetailsProps {
  user?: RegsuranceUser | null;
  onSuccess?: () => void;
  onCancel?: () => void;
  role: AllowedRole;
  formRef?: React.RefObject<{ submit: () => void } | null>;
}

interface FormValues {
  name: string;
  email: string;
  status: boolean;
  subscriptionDateRange?: [Dayjs, Dayjs];
}

const UserDetails: React.FC<UserDetailsProps> = ({
  user,
  onSuccess,
  role,
  formRef,
}) => {
  const [form] = Form.useForm();
  const { show } = useNotification();

  // Expose form submit method via ref if provided
  React.useImperativeHandle(formRef, () => ({
    submit: () => {
      form.submit();
    },
  }), [form]);

  useEffect(() => {
    if (user) {
      const statusValue =
        typeof user.status === "string"
          ? user.status.trim().toLowerCase() === "active"
          : Boolean(user.status);

      const userWithDates = user as RegsuranceUser & { subscriptionStartDate?: string; subscriptionEndDate?: string };
      form.setFieldsValue({
        name: user.name,
        email: user.email,
        status: statusValue,
        subscriptionDateRange: 
          userWithDates.subscriptionStartDate && userWithDates.subscriptionEndDate
          ? [
              dayjs(userWithDates.subscriptionStartDate), 
              dayjs(userWithDates.subscriptionEndDate)
            ]
          : undefined,
      });
    } else {
      form.resetFields();
    }
  }, [user, form]);

  const handleSubmit = async (values: FormValues) => {
    try {
      const payload: Record<string, unknown> = {
        name: values.name,
        status: user ? user.status : (values.status ? "active" : "inactive"),
        role,
      };

      if (!user) {
        payload.email = values.email;
      } else {
        payload.email = user.email;
      }

      // Add subscription dates if provided
      if (values.subscriptionDateRange && values.subscriptionDateRange.length === 2) {
        payload.subscriptionStartDate = values.subscriptionDateRange[0].format("YYYY-MM-DD");
        payload.subscriptionEndDate = values.subscriptionDateRange[1].format("YYYY-MM-DD");
      }

      if (user) {
        await axiosInstance.put(
          `/users/suppliers/${user.id}`,
          payload,
          {
            withCredentials: true,
          }
        );
        show(USER_NOTIFICATIONS.USER_UPDATED);
      } else {
        await axiosInstance.post(
          "/users/create-supplier",
          payload,
          {
            withCredentials: true,
          }
        );
        show(USER_NOTIFICATIONS.USER_CREATED());
      }

      form.resetFields();
      onSuccess?.();
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response
      ) {
        const axiosError = error as { response?: { data?: unknown } };
        show(axiosError.response?.data);
        return;
      }
      if (error instanceof Error) {
        show(null);
      } else {
        show(null);
      }
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
      initialValues={{
        status: true,
      }}
    >
      {role === USER_ROLES.SUPERADMIN ? (
        <Form.Item
          label="Name"
          name="name"
          rules={[
            { required: true, message: "Name is required" },
            { min: 2, message: "Name must be at least 2 characters long" },
          ]}
        >
          <Input />
        </Form.Item>
      ) : (
        <>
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
          {role === USER_ROLES.SUPPLIER && (
            <Row gutter={[16, 0]}>
              <Col span={12}>
                <Form.Item
                  label="Subscription Date Range"
                  name="subscriptionDateRange"
                  rules={[
                    {
                      required: !user, // Required only when creating (not editing)
                      message: "Subscription date range is required",
                    },
                    {
                      validator(_, value) {
                        // If editing and no value, allow it (not required for updates)
                        if (user && (!value || !Array.isArray(value) || value.length !== 2 || !value[0] || !value[1])) {
                          return Promise.resolve();
                        }
                        
                        // If creating, required rule will handle empty values
                        if (!value || !Array.isArray(value) || value.length !== 2 || !value[0] || !value[1]) {
                          return Promise.resolve(); // Let required rule handle the error message
                        }
                        
                        const [startDate, endDate] = value;
                        if (startDate && endDate && startDate.isAfter(endDate)) {
                          return Promise.reject(new Error("Start date must be before or equal to end date"));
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
                  />
                </Form.Item>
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
          {role === USER_ROLES.SUPPLIER && !user && (
            <Form.Item>
              <Alert
                message="User Permissions"
                description="This user will be created with 'SUPPLIER' role. They will able to upload, view data and data analytics, manage end users."
                type="info"
                showIcon
                className="crm-view-users__info-alert"
              />
            </Form.Item>
          )}
        </>
      )}
    </Form>
  );
};

export default UserDetails;
