import {
  ArrowRightOutlined,
  MailOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Col,
  ConfigProvider,
  Divider,
  Flex,
  Form,
  Input,
  Row,
  Typography,
} from "antd";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import "./login.scss";
import axiosInstance from "../../utils/axiosInstance";
import { useNotification } from "../../components";
import { AUTH_NOTIFICATIONS } from "../../constants/notifications";
import logo from '../../assets/images/logo.jpg';
import getDashboardRedirectPath from "../../utils/getDashboardRedirect";
import { setUser } from "../../redux/user/userSlice";
// const DEV_BYPASS_AUTH = true;


const { Title } = Typography;

interface FormFields {
  email: string;
  otp?: string[];
}

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const { show } = useNotification();

  const [isOTP, setIsOTP] = useState(false);
  const [email, setEmail] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);

  const [form] = Form.useForm<FormFields>();

  const handleSendOTP = async () => {
    try {
      const values = await form.validateFields(["email"]);
      setLoading(true);
      const response = await axiosInstance.post("auth/send-otp", {
        email: values.email.toLocaleLowerCase().trim(),
      });

      if (response.status === 200) {
        setEmail(values.email.toLocaleLowerCase().trim());
        setIsOTP(true);
        // Show notification from backend response
        show(response.data);
      }
    } catch (err: unknown) {
      // Handle validation errors (blank/invalid email)
      if (err && typeof err === 'object' && 'errorFields' in err) {
        const formError = err as { errorFields?: Array<{ name: string[]; errors: string[] }> };
        if (formError.errorFields && formError.errorFields.length > 0) {
          const errorMessage = formError.errorFields[0]?.errors?.[0] || "Please input your email!";
          
          // Show notification
          show(AUTH_NOTIFICATIONS.INVALID_EMAIL(errorMessage));
          
          // Set field to error state (red border will show)
          // The error message is hidden via CSS (.login-email-item .ant-form-item-explain-error)
          form.setFields([
            {
              name: 'email',
              errors: [' '], // Non-empty array keeps error state, space character is hidden via CSS
            },
          ]);
          
          // Focus the email input field
          setTimeout(() => {
            const emailInput = document.querySelector('input[type="email"]') as HTMLInputElement;
            emailInput?.focus();
          }, 100);
          return;
        }
      }

      // Handle API errors via backend notification
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: unknown; status?: number } };
        // Include status code in response data for proper notification handling
        const errorData = axiosError.response?.data;
        if (errorData && typeof errorData === 'object' && axiosError.response?.status) {
          (errorData as { status?: number }).status = axiosError.response.status;
          }
        show(errorData);
          return;
        }
      
      // Fallback for unexpected errors
      show(null);
    } finally {
      setLoading(false);
    }
  };

   


   
  // const handleSendOTP = async () => {
  //   const values = await form.validateFields(["email"]);
  
  //   if (DEV_BYPASS_AUTH) {
  //     const fakeUser = {
  //       id: "dev-user",
  //       email: values.email,
  //       role: "ADMIN", // change if needed
  //       name: "Dev User",
  //     };
  
  //     dispatch(setUser(fakeUser as any));
  //     localStorage.setItem("authToken", "dev-token");
  
  //     const redirectPath = getDashboardRedirectPath(fakeUser.role);
  //     navigate(redirectPath);
  //     return;
  //   }
  
  //   // REAL BACKEND FLOW (kept for later)
  //   try {
  //     setLoading(true);
  //     const response = await axiosInstance.post("auth/send-otp", {
  //       email: values.email.toLocaleLowerCase().trim(),
  //     });
  
  //     if (response.status === 200) {
  //       setEmail(values.email.toLocaleLowerCase().trim());
  //       setIsOTP(true);
  //       show(response.data);
  //     }
  //   } catch (err) {
  //     show(null);
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  










  const onFinishOTP = async (values: FormFields) => {
    try {
      setLoading(true);
      const response = await axiosInstance.post(
        "auth/verify-otp",
        {
          email,
          otp: Array.isArray(values.otp) ? values.otp.join("") : (values.otp || ""),
        },
        {
          withCredentials: true, // Ensure cookies from backend are stored
        }
      );

      const data = await response.data;

      if (response.status === 200) {
        localStorage.setItem("authToken", data.token);
        
        // Extract user from nested data structure: data.data.user
        const user = data?.data?.user || data?.user;
        
        // Set user data in Redux immediately before navigation
        if (user) {
          dispatch(setUser(user));
        }
        
        // Show notification from backend response
        show(data);
        
        const redirectPath = getDashboardRedirectPath(user?.role);
        navigate(redirectPath);
      } else {
        // Show notification from backend response
        show(data);
      }
    } catch (err) {
      console.log("error :: ", err);
      
      // Handle API errors via backend notification
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: unknown; status?: number } };
        // Include status code in response data for proper notification handling
        const errorData = axiosError.response?.data;
        if (errorData && typeof errorData === 'object' && axiosError.response?.status) {
          (errorData as { status?: number }).status = axiosError.response.status;
          }
        show(errorData);
          return;
      }
      
      // Fallback for unexpected errors
      show(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfigProvider
      theme={{
        components: {},
      }}
    >
      <div
        className="login-bg"
        style={{
          backgroundSize: "cover",
          backgroundPosition: "center",
          minHeight: "100vh",
        }}
      >
        <Row className="login-row" justify="center" align="middle">
          <Col>
            {!isOTP ? (
              <Card className="login-card">
                <div className="login-header">
                  <img src={logo} alt="Regsurance Logo" />
                </div>
                <Form
                  form={form}
                  className="login-form"
                  name="login"
                  layout="vertical"
                  initialValues={{ remember: true }}
                  autoComplete="off"
                >
                  <Form.Item<FormFields>
                    name="email"
                    className="login-email-item"
                    rules={[
                      { required: true, message: "Please input your email!" },
                      { type: "email", message: "Please enter a valid email!" },
                    ]}
                  >
                    <Input
                      prefix={<MailOutlined />}
                      placeholder="Enter your email"
                      size="large"
                      type="email"
                      allowClear
                      disabled={loading || googleLoading}
                      addonAfter={
                        <Button
                          type="text"
                          icon={<ArrowRightOutlined />}
                          onClick={handleSendOTP}
                          loading={loading}
                          disabled={loading || googleLoading}
                          className="login-submit-button"
                        />
                      }
                      className="login-input"
                      onPressEnter={handleSendOTP}
                    />
                  </Form.Item>
                </Form>

                <Divider style={{ borderColor: '#7cb305' }}>SSO</Divider>
                <Flex gap="small" align="flex-start" justify="center">
                  <div className="sso-login-buttons">
                    <Button
                      className="google-sso-button"
                      variant="filled"
                      shape="circle"
                      icon={
                        <svg
                          version="1.1"
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 48 48"
                          width="20"
                          height="20"
                          className="google-logo-icon"
                        >
                          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.1 2.38 29.0 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C14.65 13.92 18.88 9.5 24 9.5z"/>
                          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.59 2.96-2.29 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.75z"/>
                          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.28-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.98 6.19c.48-1.45.76-2.99.76-4.59s-.28-3.13-.76-4.58z"/>
                          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-5.22 0-9.64-3.52-11.23-8.53l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                          <path fill="none" d="M0 0h48v48H0z"/>
                        </svg>
                      }
                      size="large"
                      loading={googleLoading}
                      disabled={loading || googleLoading}
                      onClick={() => {
                        try {
                          setGoogleLoading(true);
                          const googleAuthUrl = 
                            import.meta.env.VITE_REACT_APP_API_BASE_URL +
                            "/auth/google";
                          
                          // Redirect to Google OAuth - page will navigate away immediately
                          // No timeout needed as page navigation happens synchronously
                          window.location.href = googleAuthUrl;
                        } catch {
                          // Only catch errors if redirect fails before navigation
                          setGoogleLoading(false);
                          show(AUTH_NOTIFICATIONS.GOOGLE_SSO_FAILED);
                        }
                      }}
                    />
                  </div>
                </Flex>
              </Card>
            ) : (
              <Card className="otp-card">
                <div className="otp-header">
                  <img src={logo} alt="Regsurance Logo" />
                  <Title level={3}>Enter OTP sent over email</Title>
                </div>
                <Form
                  form={form}
                  className="otp-form"
                  name="otp"
                  layout="vertical"
                  onFinish={onFinishOTP}
                  autoComplete="off"
                >
                  <Form.Item<FormFields>
                    name="otp"
                    className="otp-input-item"
                    rules={[
                      { required: true, message: "OTP Required!" },
                    ]}
                  >
                    <Input.OTP size="large" length={6} className="otp-input" />
                  </Form.Item>
                  <Form.Item>
                    <Button
                      type="primary"
                      htmlType="submit"
                      block
                      size="large"
                      loading={loading}
                    >
                      Verify OTP
                    </Button>
                  </Form.Item>
                </Form>
              </Card>
            )}
          </Col>
        </Row>
      </div>
    </ConfigProvider>
  );
};
