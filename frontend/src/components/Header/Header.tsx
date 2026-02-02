import { Dropdown, Flex, Layout, type MenuProps, Typography, Tag } from 'antd';
import { useRef } from 'react';
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axiosInstance from '../../utils/axiosInstance';
import { setUser } from "../../redux/user/userSlice";
import { UserOutlined, SettingOutlined, LogoutOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import defaultUserImage from '../../assets/images/default_user.png';
import { useNotification } from '../../components';
import { AUTH_NOTIFICATIONS } from '../../constants/notifications';
import type { RootState } from '../../redux/store';
import { SidebarComponent } from '../../components';
import { NotificationOutlined } from "@ant-design/icons";
import { BellFilled } from "@ant-design/icons";
import { Badge } from "antd";
import logo_cropped from "../../assets/images/logo_cropped.jpg";





import './index.scss';

const { Header } = Layout;
const { Text } = Typography;

const HeaderComponent = (props: { imageUrl?: string }) => {
  const nodeRef = useRef(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { show } = useNotification();
  const user = useSelector((state: RootState) => state.user);

  // Get user role (string, or 'user' as fallback)
  const userRole = user.role || 'user';
  const roleDisplay = userRole.charAt(0).toUpperCase() + userRole.slice(1).toLowerCase();

  const items: MenuProps["items"] = [
    {
      key: "user-info",
      label: (
        <div className="crm-header__user-info">
          <div className="crm-header__user-avatar">
            <img
              src={props?.imageUrl || defaultUserImage}
              alt="user"
              height={40}
              width={40}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
              }}

            />
          </div>

          <div className="crm-header__user-details">
            <Text className="crm-header__user-name">
              {user.name || "User"}
            </Text>
            <Tag className="crm-header__user-role">
              {roleDisplay}
            </Tag>
          </div>
        </div>
      ),
      disabled: true,
    },

    { type: "divider" },

    {
      key: "user-profile-link",
      label: (
        <div className="crm-header__menu-item">
          <UserOutlined />
          <span>Profile</span>
        </div>
      ),
    },
    {
      key: "user-settings-link",
      label: (
        <div className="crm-header__menu-item">
          <SettingOutlined />
          <span>Settings</span>
        </div>
      ),
    },
    // {
    //   key: "user-help-link",
    //   disabled: true,
    //   label: (
    //     <div className="crm-header__menu-item">
    //       <QuestionCircleOutlined />
    //       <span>Help</span>
    //     </div>
    //   ),
    // },
    { type: "divider" },

    {
      key: "logout",
      danger: true,
      label: (
        <div className="crm-header__menu-item crm-header__menu-item--logout">
          <LogoutOutlined />
          <span>Logout</span>
        </div>

      ),
    },
  ];


  const handleMenuClick = async (e: { key: string }) => {
    if (e.key === "logout") {
      try {
        await axiosInstance.get("auth/logout", {
          withCredentials: true,
        });
        dispatch(setUser({}));
        navigate("/");
        show(AUTH_NOTIFICATIONS.LOGOUT_SUCCESS);
      } catch (err) {
        console.error("Logout error:", err);
        show(AUTH_NOTIFICATIONS.LOGOUT_FAILED);
      }
    } else if (e.key === "user-profile-link") {
      navigate("/dashboard/profile");
    } else if (e.key === "user-settings-link") {
      navigate("/dashboard/settings");
    }
  };

  return (
    <Header className="crm-header" ref={nodeRef}>
      <Flex justify="space-between" align="center" style={{ width: '100%' }}>


        {/* Left side - Logo name */}
        <div className='brand-logo'>
          <div style={{ marginRight: "6px" }}>
            <img src={logo_cropped} alt="Logo" style={{ height: 50 }} />
          </div>
          <div>
            <span className="brand-logo__pax">Pax</span>
            <span className="brand-logo__hub">Hub</span>
          </div>
        </div>




        {/* center menu items */}
        <div>
          <SidebarComponent />
        </div>



        {/* Right side - User profile */}
        <Flex align="center" gap="small">

          {/* notification icon */}
          <p style={{ marginRight: "20px" }}>
            <Badge dot>
              <BellFilled
                style={{
                  fontSize: "28px",
                  color: "#6b7280",
                  cursor: "pointer"
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#000")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#9ca3af")}
              />

            </Badge>
          </p>




          <Dropdown
            menu={{
              items,
              onClick: handleMenuClick,
              style: {
                minWidth: 250,
                minHeight: 200,
                padding: 8,
              },
            }}
            trigger={["click"]}
            placement="bottomRight"
            overlayStyle={{
              zIndex: 3000,     // 👈 increase z-index
              marginTop: 18,     // 👈 push popup downward
              marginRight: -18,
            }}
          >


            <Flex align="center" style={{ cursor: 'pointer' }}>
              <img
                src={props?.imageUrl || defaultUserImage}
                alt="user profile photo"
                height={40}
                width={40}
              />
            </Flex>
          </Dropdown>
        </Flex>

      </Flex>
    </Header>
  );
};

export default HeaderComponent;
