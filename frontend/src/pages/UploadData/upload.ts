import axios from "axios";
import axiosInstance from "../../utils/axiosInstance";

type ProgressCallback = (progress: number) => void;
type SuccessCallback = (message: string) => void;
type ErrorCallback = (title: string, description: string) => void;
type RefreshCallback = () => void | Promise<void>;

/**
 * Trigger lambda processing for uploaded document (background call)
 * @param documentKey - The S3 document key
 * @param userID - The user ID who uploaded the file (for security validation)
 * @param onRefresh - Callback to refresh table on success
 */
const triggerLambdaProcessing = async (
  documentKey: string,
  userID: number,
  onRefresh?: RefreshCallback
): Promise<void> => {
  try {
    // Use backend proxy route instead of calling lambda directly
    await axiosInstance.post(
      '/file/trigger-cleanup',
      { documentKey, userID }
    );
    
    // Refresh table on success (background operation, user doesn't need to know)
    if (onRefresh) {
      await onRefresh();
    }
  } catch (err) {
    // Log error but don't show to user - this is a background operation
    console.error('❌ Lambda trigger failed (background operation):', err);
    if (axios.isAxiosError(err)) {
      console.error('Lambda error details:', {
        status: err.response?.status,
        statusText: err.response?.statusText,
        data: err.response?.data,
        message: err.message,
        url: err.config?.url,
      });
    }
  }
};

/**
 * Manual trigger lambda processing (for super admin failsafe)
 * @param documentKey - The S3 document key
 * @param userID - The user ID (for security validation)
 * @param isSuperAdmin - Whether the user is a super admin
 * @param onRefresh - Callback to refresh table on success
 */
export const triggerLambdaProcessingManual = async (
  documentKey: string,
  userID: number,
  isSuperAdmin: boolean,
  onRefresh?: RefreshCallback
): Promise<void> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Use x-access-layer for super admin, x-triggered for regular users
  if (isSuperAdmin) {
    headers['x-access-layer'] = 'SUPER_USER';
  }

  // Use backend proxy route instead of calling lambda directly
  const response = await axiosInstance.post( '/file/trigger-cleanup',
    { documentKey, userID },
    { headers }
  );
  
  // Refresh table on success
  if (onRefresh) {
    await onRefresh();
  }

  return response.data;
};

/**
 * Upload a file to the server
 * @param file - The file to upload
 * @param onProgress - Progress callback function
 * @param onSuccess - Success callback function
 * @param onError - Error callback function
 * @param onRefresh - Optional callback to refresh table after lambda trigger
 * @returns Promise<void>
 */
export const uploadFile = async (
  file: File | null,
  onProgress: ProgressCallback,
  onSuccess: SuccessCallback,
  onError: ErrorCallback,
  onRefresh?: RefreshCallback,
  userID?: number
): Promise<void> => {
  if (!file) {
    onError("File Required", "Please select a file first");
    return;
  }

  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await axios.post(
      `${import.meta.env.VITE_REACT_APP_API_BASE_URL}/file/upload`,
      formData,
      {
        withCredentials: true,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            onProgress(percentCompleted);
          }
        },
      }
    );

    // Check for key_name in response (backend returns key_name directly)
    const documentKey = response?.data?.key_name || response?.data?.file?.key;
    
    if (documentKey && documentKey !== '') {
      // Call success callback first (this will refresh table immediately)
      onSuccess( response.data.message || "File uploaded successfully!" );
      
      // Trigger lambda processing in background (fire and forget)
      // This happens in parallel - don't await, let it run independently. After lambda succeeds, it will refresh the table again
      // Pass userID for security validation
      if (userID) {
        triggerLambdaProcessing(documentKey, userID, onRefresh).catch(() => {
          // Silently handle errors - this is a background operation
        });
      }
    } else {
      onError("Upload Failed", "No file key returned from server");
    }
  } catch (err) {
    console.error("Upload failed:", err);
    onError("Upload Failed", "Failed to upload file. Please try again.");
  }
};

/**
 * Validate file before upload
 * @param file - The file to validate
 * @param onError - Error callback function
 * @returns Whether the file is valid
 */
export const validateFile = (file: File | null, onError: ErrorCallback): boolean => {
  if (!file) {
    onError("File Required", "Please select a file first");
    return false;
  }

  // Check file extension
  const fileExtension = file.name
    .split(".")
    .pop()
    ?.toLowerCase();
  
  if (fileExtension !== "xlsx" && fileExtension !== "xls") {
    onError("Invalid File Type", "Please select only Excel files (.xlsx or .xls)");
    return false;
  }

  // Check file size (limit to 100MB)
  const maxSize = 100 * 1024 * 1024; // 100MB
  if (file.size > maxSize) {
    onError("File Too Large", "File size must be less than 100MB");
    return false;
  }

  return true;
};

/**
 * Simulate upload progress for better UX
 * @param setProgress - Function to update progress state
 * @param onComplete - Callback when progress reaches 90%
 * @returns Interval ID for cleanup
 */
export const simulateProgress = (
  setProgress: (progress: number) => void,
  onComplete?: () => void
): number => {
  let currentProgress = 0;
  
  const interval = setInterval(() => {
    currentProgress += 10;
    setProgress(currentProgress);
    
    if (currentProgress >= 90) {
      clearInterval(interval);
      if (onComplete) onComplete();
    }
  }, 200);
  
  return interval as unknown as number;
};
