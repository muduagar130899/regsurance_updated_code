import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../redux/store';
import axiosInstance from '../../../utils/axiosInstance';
import { useUploadsData } from './useUploadsData';
import { useNotification } from '../../../components/Notification/useNotification';

export const useFetchUserUploads = () => {
  const user = useSelector((state: RootState) => state.user);
  const { setUploadsData, setAllSKUs } = useUploadsData();
  const uploadsFetchedRef = useRef<number | null>(null);
  const { show } = useNotification();

  useEffect(() => {
    if (!user?.id) return;
    
    // Prevent duplicate fetches for the same user (e.g., from React StrictMode in development)
    if (uploadsFetchedRef.current === user.id) return;
    
    const fetchUserUploads = async () => {
      uploadsFetchedRef.current = user.id;
      try {
        const response = await axiosInstance.get(
          `/data/specific-uploads?userID=${user.id}`,
          {
            withCredentials: true,
          }
        );
        
        const { data: uploads, allSKUs, success } = response.data || {};

        // Handle backend-declared failures (HTTP 200 with success: false)
        if (success === false) {
          show(response.data);
          uploadsFetchedRef.current = null; // Allow retry after failure
          return;
        }
        
        if (uploads && Array.isArray(uploads)) {
          setUploadsData(uploads);
        }
        
        if (allSKUs && Array.isArray(allSKUs)) {
          setAllSKUs(allSKUs);
        }
      } catch (err: unknown) {
        // Reset on error so retry is possible
        uploadsFetchedRef.current = null;
        
        // Delegate all error handling to the centralized notification handler
        show(err);
      }
    };

    fetchUserUploads();
  }, [user?.id, setUploadsData, setAllSKUs, show]);
};
