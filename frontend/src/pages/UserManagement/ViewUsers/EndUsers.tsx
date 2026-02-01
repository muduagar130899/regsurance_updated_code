import React from "react";
import ViewUsers from "./index";
import { USER_ROLES } from "@common-library";

const ViewEndUsers: React.FC = () => {
  return <ViewUsers role={USER_ROLES.END_USER} />;
};

export default ViewEndUsers;
