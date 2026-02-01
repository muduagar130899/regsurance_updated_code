import React from "react";
import ViewUsers from "./index";
import { USER_ROLES } from "@common-library";

const ViewSuppliers: React.FC = () => {
  return <ViewUsers role={USER_ROLES.SUPPLIER} />;
};

export default ViewSuppliers;
