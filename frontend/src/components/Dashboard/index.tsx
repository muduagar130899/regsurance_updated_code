import { Outlet } from "react-router-dom";
import { AppLayout } from "../../layouts";

export const DashboardLayout = () => {
  return (
    <AppLayout>
      <div className="route-content">
        <Outlet />
      </div>
    </AppLayout>
  );
};
