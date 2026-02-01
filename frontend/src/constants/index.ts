import { PATH_AUTH, PATH_DASHBOARD, PATH_ERROR } from "./routes.ts";

const DASHBOARD_ITEMS = [{ title: "default", path: PATH_DASHBOARD.default }];

const AUTHENTICATION_ITEMS = [{ title: "sign in", path: PATH_AUTH.signin }];

const ERROR_ITEMS = [
  { title: "400", path: PATH_ERROR.error400 },
  { title: "403", path: PATH_ERROR.error403 },
  { title: "404", path: PATH_ERROR.error404 },
  { title: "500", path: PATH_ERROR.error500 },
  { title: "503", path: PATH_ERROR.error503 },
];

export {
  PATH_DASHBOARD,
  PATH_AUTH,
  PATH_ERROR,
  AUTHENTICATION_ITEMS,
  ERROR_ITEMS,
  DASHBOARD_ITEMS,
};
export * from './notifications';
