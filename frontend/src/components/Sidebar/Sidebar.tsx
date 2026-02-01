import {
  ConfigProvider,
  Layout,
  type SiderProps,
} from "antd";
import { useRef } from "react";
import { useSelector } from "react-redux";
import { COLOR } from "../../constants/color.ts";
import type { RootState } from "../../redux/store.ts";
import { AdminSidebar, SupplierSidebar, UserSidebar } from "./index.ts";
import './index.scss';

const { Sider } = Layout;

type SideNavProps = SiderProps & {
  onMenuItemClick?: () => void;
};

const SidebarComponent = ({ ...others }: SideNavProps) => {
  const nodeRef = useRef(null);
  const { role } = useSelector((state: RootState) => state.user);

  const hasRole = (checkRole: string) =>
    role?.toLowerCase() === checkRole.toLowerCase();

  const renderSidebar = () => {
    if (hasRole("superadmin")) {
      return <AdminSidebar />;
    }

    if (hasRole("supplier")) {
      return <SupplierSidebar />;
    }

    return <UserSidebar />;
  };

  return (
    <Sider
  className="crm-sidebar"
  ref={nodeRef}
  collapsedWidth="0"
  width="100%"
  style={{ height: "auto" }}   //  important
  {...others}
>

      <ConfigProvider
        theme={{
          components: {
            Menu: {
              itemBg: "none",
              itemSelectedBg: COLOR["100"],
              itemHoverBg: COLOR["50"],
              itemSelectedColor: COLOR["600"],
            },
          },
        }}
      >
        {renderSidebar()}
      </ConfigProvider>
    </Sider>
  );
};

export default SidebarComponent;
