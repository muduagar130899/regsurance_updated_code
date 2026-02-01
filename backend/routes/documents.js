import express from "express";
import { Upload, User, UserRole } from "../orm.js";
import { dataUploadedToCollection } from 'common-library';
import { requireAuth } from './auth.js';
import { checkUserStatus } from '../middleware/checkUserStatus.js';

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
  
  return null;
};

/**
 * Get all processed data for edit (returns in multipleSKU format)
 * GET /documents/edit-data
 * Returns: All processedData from latest upload in MultipleSearchResponse format
 */
router.get("/edit-data", requireAuth, checkUserStatus, async (req, res) => {
  try {
    // Get effective userID (supplier ID for VIEWER, own ID for others)
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'userID is required'
      });
    }

    // Get the latest upload for this user
    const upload = await dataUploadedToCollection.findOne({ userID: effectiveUserID })
      .sort({ createdAt: -1 });

    if (!upload) {
      return res.status(404).json({
        success: false,
        error: 'No uploads found for user'
      });
    }

    // Get all rows from the upload and group by SKU
    const allRows = (upload.processedData?.processed?.data || [])
      .map(row => ({ rowIndex: row.rowIndex, data: row.data }));

    // Group rows by SKU
    const skuGroups = {};
    allRows.forEach(row => {
      const sku = row.data?.product_sku || 'UNKNOWN';
      if (!skuGroups[sku]) {
        skuGroups[sku] = [];
      }
      skuGroups[sku].push(row);
    });

    // Convert to MultipleSearchResponse format
    const results = Object.keys(skuGroups).map(sku => ({
      sku: sku,
      uploadId: upload._id.toString(),
      headers: upload.headers,
      matchingRows: skuGroups[sku]
    }));

    const response = {
      success: true,
      message: `Found ${allRows.length} row(s) in latest upload`,
      data: results,
      notFound: [],
      summary: {
        total: Object.keys(skuGroups).length,
        found: Object.keys(skuGroups).length,
        notFound: 0
      }
    };

    res.status(200).json(response);

  } catch (error) {
    console.error('Error fetching edit data:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

/**
 * Get all documents/uploads from PostgreSQL
 * GET /documents/all-uploads
 * Security: Always filters by authenticated user's effective ID (supplier ID for VIEWER, own ID for others)
 */
router.get("/all-uploads", requireAuth, checkUserStatus, async (req, res) => {
  try {
    // Get effective userID (supplier ID for VIEWER, own ID for others)
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: "User ID is required. Please ensure you are authenticated.",
      });
    }

    // Always filter by effective user ID for security
    const uploads = await Upload.findAll({
      where: { user_id: effectiveUserID },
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

export default router;
