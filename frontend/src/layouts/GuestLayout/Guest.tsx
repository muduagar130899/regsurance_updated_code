import { FloatButton, Layout, theme } from "antd";
import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  CSSTransition,
  SwitchTransition,
  TransitionGroup,
} from "react-transition-group";
import { NProgress } from "../../components";
import { setUser } from "../../redux/user/userSlice";
import axiosInstance from "../../utils/axiosInstance";
import getDashboardRedirectPath from "../../utils/getDashboardRedirect";

const { Content } = Layout;

export const GuestLayout = () => {
  const {
    token: { borderRadius },
  } = theme.useToken();
  const [isLoading, setIsLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const refreshFetchedRef = useRef(false);

  const nodeRef = useRef(null);

  useEffect(() => {
    // Skip auth check on callback route - AuthCallback component handles it
    if (location.pathname === "/auth/callback") {
      setIsLoading(false);
      return;
    }

    // Prevent duplicate fetches (e.g., from React StrictMode in development)
    if (refreshFetchedRef.current) return;
    
    refreshFetchedRef.current = true;
    
    axiosInstance
      .get("/auth/refresh", {
        withCredentials: true,
      })
      .then((response) => {
        if (response.data.authenticated) {
          dispatch(setUser(response.data.user));
          const redirectPath = getDashboardRedirectPath(response.data.user?.role);
          navigate(redirectPath);
        }
        setIsLoading(false);
      })
      .catch((error) => {
        console.error("Error checking authentication:", error);
        // Handle error, e.g., show a notification or redirect to login
        setIsLoading(false);
        refreshFetchedRef.current = false; // Reset on error so retry is possible
      });
  }, [navigate, dispatch, location.pathname]);

  return (
    <>
      <NProgress isAnimating={isLoading} key={location.key} />
      <Layout
        className="layout"
        style={{
          minHeight: "100vh",
          // backgroundColor: 'white',
        }}
      >
        <Content
          style={{
            borderRadius,
            transition: "all .25s",
          }}
        >
          <TransitionGroup>
            <SwitchTransition>
              <CSSTransition
                key={`css-transition-${location.key}`}
                nodeRef={nodeRef}
                onEnter={() => {
                  setIsLoading(true);
                }}
                onEntered={() => {
                  setIsLoading(false);
                }}
                timeout={300}
                classNames="page"
                unmountOnExit
              >
                {() => (
                  <div
                    ref={nodeRef}
                    className="site-layout-content"
                    style={{ background: "none" }}
                  >
                    <Outlet />
                  </div>
                )}
              </CSSTransition>
            </SwitchTransition>
          </TransitionGroup>
          <FloatButton.BackTop />
        </Content>
      </Layout>
    </>
  );
};
