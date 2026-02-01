import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";
import { Login } from "./pages/Login";

const ReactRoute = () => {
  const isAuthenticated = () => {
    // For demo: check localStorage or context for auth token
    return !!localStorage.getItem("authToken");
  };

  // Protected route component
  const ProtectedRoute = () => {
    return isAuthenticated() ? <Outlet /> : <Navigate to="/login" replace />;
  };

  const PublicRoute = () => {
    return isAuthenticated() ? <Navigate to="/" replace /> : <Outlet />;
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<div>Home (Protected)</div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default ReactRoute;
