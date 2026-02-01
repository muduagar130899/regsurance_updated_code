import express from "express";
import multer from "multer";
import axios from "axios";
import { uploadFileToS3, dataUploadedToCollection, SelectedView } from 'common-library';
import { Upload, User, UserRole } from '../orm.js';
import { requireAuth } from './auth.js';
import { checkUserStatus } from '../middleware/checkUserStatus.js';
import { logDataActivity, DATA_ACTIVITY_TYPE } from './logActivityHelpers.js';

const router = express.Router();

/**
 * Helper function to get the effective userID for data filtering
 * If user is VIEWER, returns their createdByUserId (supplier ID)
 * Otherwise returns the user's own ID
 */
const getEffectiveUserID = async (req) => {
  // If user is authenticated, use their info (prioritize authenticated user for security)
  if (req.isAuthenticated() && req.user) {
    const userId = req.user.id || req.user.userId;
    
    if (!userId) {
      return null;
    }
    
    // Get user with role information
    const user = await User.findByPk(userId, {
      include: [
        {
          model: UserRole,
          as: 'userRole',
          attributes: ['id', 'role'],
        },
      ],
    });

    if (user && user.userRole) {
      const roleName = user.userRole.role;
      
      // If user is VIEWER, use their createdByUserId (supplier ID)
      if (roleName === 'VIEWER' && user.createdByUserId) {
        return user.createdByUserId;
      }
    }
    
    // For non-VIEWER users or if no createdByUserId, use their own ID
    return userId;
  }
  
  // Fallback to provided userID (for backward compatibility with unauthenticated requests)
  const providedUserID = req.query?.userID || req.body?.userID;
  return providedUserID ? parseInt(providedUserID) : null;
};

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only Excel files
    const allowedMimes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only Excel files (.xlsx, .xls) are allowed.'), false);
    }
  },
});

/**
 * Upload file to S3 and save to database
 * POST /upload
 */
router.post('/upload', requireAuth, checkUserStatus, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file provided'
      });
    }

    // Get user ID from authenticated session
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    // Upload file to S3
    const s3Result = await uploadFileToS3(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      {
        originalName: req.file.originalname,
        uploadedBy: String(userId),
        uploadedAt: new Date().toISOString(),
      }
    );

    if (!s3Result.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to upload file to S3',
        details: s3Result.error
      });
    }

    // Save upload record to PostgreSQL
    await Upload.create({
      user_id: parseInt(userId),
      key_name: s3Result.key,
      processing_status: 'PROCESSING',
      s3_meta: {
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        s3Url: s3Result.url,
        s3Bucket: s3Result.bucket,
      },
    });

    // Log data upload activity
    await logDataActivity(parseInt(userId), DATA_ACTIVITY_TYPE.UPLOAD);

    res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      key_name: s3Result.key,
    });

  } catch (error) {
    console.error('Error uploading file:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

/**
 * Get all documents/uploads from PostgreSQL
 * GET /uploads/all-uploads?user_id=1 (optional, filters by user_id if provided)
 */
router.get("/all-uploads", requireAuth, checkUserStatus, async (req, res) => {
  try {
    // Get user_id from query parameter (optional filter)
    const userId = req.query?.user_id ? parseInt(req.query.user_id) : null;

    // Build where clause
    const whereClause = userId ? { user_id: userId } : {};

    const uploads = await Upload.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: "uploadedBy",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [["created_at", "DESC"]],
      attributes: ['id', 'key_name', 'processing_status', 's3_meta', 'created_at', 'updated_at'],
    });

    const documents = uploads.map((upload) => {
      const plain = upload.get({ plain: true });
      const meta = plain.s3_meta ?? {};
      // Check for fileName first, then originalName as fallback
      const fileName = meta.fileName || meta.originalName || plain.key_name;
      return {
        id: plain.id,
        documentKey: plain.key_name,
        status: plain.processing_status,
        originalName: fileName || null,
        uploadedBy: plain.uploadedBy
          ? {
              id: plain.uploadedBy.id,
              name: plain.uploadedBy.name,
              email: plain.uploadedBy.email,
            }
          : null,
        uploadedAt: plain.created_at,
      };
    });

    res.json({ success: true, data: documents });
  } catch (error) {
    console.error("Failed to fetch documents:", error);
    res.status(500).json({ success: false, error: "Failed to fetch documents" });
  }
});

/**
 * Get all uploads for a specific user (MongoDB processed data)
 * GET /uploads?userID=30 (optional, will use authenticated user if not provided)
 */
router.get('/specific-uploads', requireAuth, checkUserStatus, async (req, res) => {
  try {
    // Get effective userID (supplier ID for VIEWER, own ID for others)
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'userID is required'
      });
    }

    const uploads = await dataUploadedToCollection.find({ userID: effectiveUserID })
      .sort({ createdAt: -1 })
      .select('userID documentKey processingStatus createdAt updatedAt _id');

    // Extract all SKUs from all uploads for this user
    const allUploadsWithData = await dataUploadedToCollection.find({ userID: effectiveUserID })
      .select('processedData.processed.data');
    
    const allSKUs = [];
    allUploadsWithData.forEach(upload => {
      if (upload.processedData && upload.processedData.processed && upload.processedData.processed.data) {
        upload.processedData.processed.data.forEach(row => {
          if (row.data && row.data.product_sku) {
            allSKUs.push(row.data.product_sku);
          }
        });
      }
    });

    // Remove duplicates and sort
    const uniqueSKUs = [...new Set(allSKUs)].sort();

    // Fetch selected views for all uploads
    // Use authenticated user's ID (not effectiveUserID) so each viewer has their own views
    const authenticatedUserId = req.user?.id || req.user?.userId;
    const uploadIds = uploads.map(upload => upload._id);
    const selectedViews = authenticatedUserId ? await SelectedView.find({
      userID: authenticatedUserId,
      uploadId: { $in: uploadIds }
    }).select('uploadId singleSKUSelectedColumns multipleSKUSelectedColumns downloadExtractColumns') : [];

    // Create maps for all view types
    const singleSKUViewMap = {};
    const multipleSKUViewMap = {};
    const downloadExtractViewMap = {};
    
    selectedViews.forEach(view => {
      const uploadIdStr = view.uploadId.toString();
      if (view.singleSKUSelectedColumns && view.singleSKUSelectedColumns.length > 0) {
        singleSKUViewMap[uploadIdStr] = view.singleSKUSelectedColumns;
      }
      if (view.multipleSKUSelectedColumns && view.multipleSKUSelectedColumns.length > 0) {
        multipleSKUViewMap[uploadIdStr] = view.multipleSKUSelectedColumns;
      }
      if (view.downloadExtractColumns && view.downloadExtractColumns.length > 0) {
        downloadExtractViewMap[uploadIdStr] = view.downloadExtractColumns;
      }
    });

    // Add selectedView to each upload response
    const uploadsWithViews = uploads.map(upload => {
      const uploadObj = upload.toObject();
      const uploadIdStr = upload._id.toString();
      uploadObj.singleSKUSelectedColumns = singleSKUViewMap[uploadIdStr] || null;
      uploadObj.multipleSKUSelectedColumns = multipleSKUViewMap[uploadIdStr] || null;
      uploadObj.downloadExtractColumns = downloadExtractViewMap[uploadIdStr] || null;
      return uploadObj;
    });

    res.status(200).json({
      success: true,
      message: `Found ${uploads.length} upload(s) for user ${effectiveUserID}`,
      data: uploadsWithViews,
      allSKUs: uniqueSKUs
    });

  } catch (error) {
    console.error('Error fetching uploads:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

/**
 * Get specific upload by ID (MongoDB)
 * GET /upload/:id
 */
router.get('/upload/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const upload = await dataUploadedToCollection.findById(id);

    if (!upload) {
      return res.status(404).json({
        success: false,
        message: 'Upload not found'
      });
    }

    res.status(200).json({
      success: true,
      data: upload
    });

  } catch (error) {
    console.error('Error fetching upload:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

/**
 * POST /api/file/trigger-cleanup
 * Proxy route to trigger lambda cleanup processing
 * This route forwards requests to the lambda service
 */
router.post('/trigger-cleanup', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const lambdaUrl = process.env.LAMBDA_CLEANUP_URL;
    
    if (!lambdaUrl) {
      return res.status(500).json({
        success: false,
        error: 'Lambda URL is not configured'
      });
    }

    const { documentKey, userID } = req.body;

    if (!documentKey) {
      return res.status(400).json({
        success: false,
        error: 'documentKey is required'
      });
    }

    // Determine headers based on user role and request headers
    const headers = {
      'Content-Type': 'application/json',
    };

    // Check if request has x-access-layer header (super admin)
    if (req.headers['x-access-layer'] === 'SUPER_USER') {
      headers['x-access-layer'] = 'SUPER_USER';
    } else {
      headers['x-triggered'] = 'EVENT_BRIDGE';
    }

    // Forward request to lambda
    const lambdaResponse = await axios.post( `${lambdaUrl}/process-data-cleanup`,
      { documentKey, userID },
      { headers }
    );

    // Return lambda response
    res.status(lambdaResponse.status).json(lambdaResponse.data);

  } catch (error) {
    if (axios.isAxiosError(error)) {
      // Forward lambda error response
      return res.status(error.response?.status || 500).json({
        success: false,
        error: error.response?.data?.error || 'Lambda request failed',
        details: error.response?.data?.details || error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

export default router;
