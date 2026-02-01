import React from "react";
import ViewUsers from "./index";
import { USER_ROLES } from "@common-library";

const ViewAdmins: React.FC = () => {
  return <ViewUsers role={USER_ROLES.SUPERADMIN} />;
};

export default ViewAdmins;
