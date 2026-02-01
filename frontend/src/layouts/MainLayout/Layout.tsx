import { NProgress, HeaderComponent, FooterComponent, SidebarComponent } from '../../components';
import axiosInstance from '../../utils/axiosInstance.ts';
import { Row, Col, Spin } from 'antd';
import { useEffect, type ReactNode, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

import './layout.scss';
import { setUser } from '../../redux/user/userSlice.ts';
import { PATH_DASHBOARD } from '../../constants/routes.ts';
import type { RootState } from '../../redux/store.ts';

type AppLayoutProps = {
  children: ReactNode;
};

export const AppLayout = ({ children }: AppLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const refreshFetchedRef = useRef(false);
  const { role, isAuthenticated } = useSelector((state: RootState) => state.user);

  const [isLoading, setIsLoading] = useState(true);
  const [isInitializing, setIsInitializing] = useState(true);

  const hasRole = (checkRole: string) =>
    role?.toLowerCase() === checkRole.toLowerCase();

  const isViewer = hasRole("VIEWER") || hasRole("viewer") || hasRole("END_USER");
  
  // Check if we have user data loaded
  const hasRoleLoaded = role !== null && role !== undefined;
  const hasUserData = isAuthenticated && hasRoleLoaded;
  
  // Don't show sidebar if loading, not authenticated, roles not loaded, or user is a viewer
  // Only show sidebar when we have confirmed the user is not a viewer
  const shouldShowSidebar = hasUserData && !isViewer;

  useEffect( () => {
    // If user data already exists in Redux (e.g., from OTP verification), use it
    if (hasUserData) {
      setIsLoading(false);
      setIsInitializing(false);
      return;
    }

    // Prevent duplicate fetches (e.g., from React StrictMode in development)
    if (refreshFetchedRef.current) return;
    
    refreshFetchedRef.current = true;
    setIsLoading(true);
    
    axiosInstance
      .get("/auth/refresh", {
        withCredentials: true,
      })
      .then((response) => {
        if (response.data.authenticated) {
          dispatch(setUser(response.data.user));
          setIsLoading(false);
          setIsInitializing(false);
        } else {
          navigate("/");
          setIsLoading(false);
          setIsInitializing(false);
        }
      })
      .catch((error) => {
        navigate("/");
        console.log("Error fetching user data:", error);
        setIsLoading(false);
        setIsInitializing(false);
        refreshFetchedRef.current = false; // Reset on error so retry is possible
      });
  }, [dispatch, navigate, hasUserData] );

  // Redirect VIEWER users to Search & Download by default (only if not already there)
  useEffect(() => {
    if (hasUserData && isViewer && location.pathname === PATH_DASHBOARD.default) {
      navigate(PATH_DASHBOARD.SearchDownloadData, { replace: true });
    }
  }, [hasUserData, isViewer, location.pathname, navigate]);

  // Scroll to top when route changes (fixes header offset issue after login)
  useEffect(() => {
    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    });
  }, [location.pathname]);

  // Show loading screen until user data is confirmed
  if (isInitializing || !hasUserData) {
    return (
      <div className="crm-layout crm-layout__loading-screen">
        <NProgress isAnimating={isLoading} key={location.key} />
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="crm-layout">
      <NProgress isAnimating={isLoading} key={location.key} />
      
      <Row className="crm-layout__header-row" style={{ marginTop: 0, marginBottom: 0 }}>
        <Col className="crm-layout__header-wrap" span={24} style={{ paddingTop: 0 }}>
          <HeaderComponent />
        </Col>
      </Row>


      <Row style={{ padding: '30px 0' }}>
        {/* {shouldShowSidebar && (
        <Col className="crm-layout__sidebar-space" span={4}>
          <SidebarComponent />
        </Col>
        )} */}
        <Col 
  className="crm-layout__content-space overflow-scroll" 
  span={shouldShowSidebar ? 22 : 22} 
  offset={shouldShowSidebar ? 1 : 1}
>
  <div className="crm-layout-content route-content">
    { children }
  </div>
</Col>

      </Row>

      <Row>
        <Col span={24}>
          <FooterComponent />
        </Col>
      </Row>

    </div>
  );
};
