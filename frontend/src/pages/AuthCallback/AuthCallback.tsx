import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Spin } from "antd";
import axiosInstance from "../../utils/axiosInstance";
import { setUser } from "../../redux/user/userSlice";
import getDashboardRedirectPath from "../../utils/getDashboardRedirect";
import { useNotification } from "../../components";
import { AUTH_NOTIFICATIONS } from "../../constants/notifications";

const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { show } = useNotification();

  // Prevent duplicate concurrent API calls (e.g., from React StrictMode in development)
  const fetchingRef = useRef(false);

  useEffect(() => {
    // Prevent duplicate concurrent calls
    if (fetchingRef.current) {
      return;
    }

    fetchingRef.current = true;
    let retryCount = 0;
    const maxRetries = 3;
    const retryDelay = 500; // 500ms delay between retries

    const handleCallback = async () => {
      try {
        console.log("AuthCallback: Fetching user data, attempt:", retryCount + 1);
        
        // Fetch user data from backend (session is already established)
        const response = await axiosInstance.get("/auth/refresh", {
          withCredentials: true,
        });

        if (response.data.authenticated && response.data.user) {
          // Set user data in Redux
          dispatch(setUser(response.data.user));

          // Redirect to appropriate dashboard based on role
          const redirectPath = getDashboardRedirectPath(response.data.user?.role);
          navigate(redirectPath, { replace: true });
        } else {
          // Not authenticated, redirect to home
          console.log("AuthCallback: Not authenticated, redirecting to home");
          navigate("/", { replace: true });
        }
      } catch (err) {
        console.error("Error in auth callback:", err);
        
        // Retry logic - session might not be ready yet
        if (retryCount < maxRetries) {
          retryCount++;
          console.log(`AuthCallback: Retrying in ${retryDelay}ms (attempt ${retryCount}/${maxRetries})`);
          setTimeout(handleCallback, retryDelay);
        } else {
          console.error("AuthCallback: Max retries reached, redirecting to home");
          show(AUTH_NOTIFICATIONS.AUTHENTICATION_ERROR);
          navigate("/", { replace: true });
          fetchingRef.current = false; // Reset on error so retry is possible
        }
      }
    };

    // Small delay to ensure session is ready
    const timeoutId = setTimeout(handleCallback, 100);
    
    return () => {
      clearTimeout(timeoutId);
      fetchingRef.current = false; // Reset on unmount
    };
  }, [navigate, dispatch, show]);

  return (
    <div style={{ 
      minHeight: "100vh", 
      display: "flex", 
      alignItems: "center", 
      justifyContent: "center" 
    }}>
      <Spin size="large" tip="Completing authentication..." />
    </div>
  );
};

export default AuthCallback;
