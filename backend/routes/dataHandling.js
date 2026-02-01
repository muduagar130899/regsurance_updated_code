import express from "express";
import { dataUploadedToCollection, SelectedView, SKU_SEARCH_TYPE } from 'common-library';
import mongoose from 'mongoose';
import { User, UserRole, RecentSearch } from '../orm.js';
import { requireAuth } from './auth.js';
import { checkUserStatus } from '../middleware/checkUserStatus.js';

const router = express.Router();

// View type constants for selected views
const VIEW_TYPE = {
  SINGLE: 'single',
  MULTIPLE: 'multiple',
  DOWNLOAD_EXTRACT: 'download-extract'
};

// Valid view types array for validation
const VALID_VIEW_TYPES = Object.values(VIEW_TYPE);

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

/**
 * Filter items by SKU
 * POST /filterItem
 */
router.post('/filterItem', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const { sku, skus, from } = req.body;
    // Check if request is from recent searches page or download-extract (to prevent saving to recent searches)
    const isFromRecentSearches = from === 'recent-searches';
    const isFromDownloadExtract = from === VIEW_TYPE.DOWNLOAD_EXTRACT;

    // Get effective userID (supplier ID for VIEWER, own ID for others)
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'userID is required'
      });
    }

    // Support both single SKU and array of SKUs
    let skuList = [];
    if (skus && Array.isArray(skus)) {
      // Multiple SKUs: apply regex to each to keep only numbers
      skuList = skus.map(s => String(s || '').trim().replace(/[^0-9]/g, '')).filter(s => s.length > 0);
    } else if (sku) {
      // Single SKU: keep existing behavior
      skuList = [String(sku).trim()];
    } else {
      return res.status(400).json({
        success: false,
        error: 'Either sku or skus parameter is required'
      });
    }

    if (skuList.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid SKUs provided'
      });
    }

    const results = [];
    const notFoundSKUs = [];

    // Process each SKU
    for (const skuValue of skuList) {
      const skuStr = String(skuValue).trim();
      // Escape special regex characters for exact match
      const escaped = skuStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Use exact match regex (no leading zero wildcard)
      const skuRegex = new RegExp(`^${escaped}$`, 'i');

      const baseCriteria = {
        'processedData.processed.data': {
          $elemMatch: { 'data.product_sku': { $regex: skuRegex } }
        }
      };

      const upload = await dataUploadedToCollection.findOne({ userID: effectiveUserID, ...baseCriteria }).sort({ createdAt: -1 });

      if (upload) {
        // Extract relevant data for the upload (all matching rows)
        // Use exact match - "001" matches only "001", not "0001" or "1"
        const matchingRows = (upload.processedData?.processed?.data || [])
          .filter(row => {
            const val = String(row?.data?.product_sku || '').trim();
            // Exact string match (case-insensitive)
            return val.toLowerCase() === skuStr.toLowerCase();
          })
          .map(row => ({ rowIndex: row.rowIndex, data: row.data }));

        results.push({
          sku: skuValue,
          uploadId: upload._id.toString(),
          headers: upload.headers,
          matchingRows
        });
      } else {
        notFoundSKUs.push(skuValue);
      }
    }

    // If single SKU request (backward compatibility), return old format
    if (!skus && sku) {
      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: `No data found for SKU: ${sku}`
        });
      }

      const singleResponse = {
        success: true,
        message: `Found 1 upload containing SKU: ${sku}`,
        data: [{
          uploadId: results[0].uploadId,
          headers: results[0].headers,
          matchingRows: results[0].matchingRows
        }]
      };

      // Save search to recent searches (only if user is authenticated and not from recent searches page)
      if (!isFromRecentSearches) {
        try {
          const authenticatedUserId = req.user?.id || req.user?.userId;
          if (authenticatedUserId) {
            // Determine search type
            const searchType = SKU_SEARCH_TYPE.SINGLE;
            
            // Create search string
            const searchString = sku;
            
            // Check how many searches the user has
            const existingSearches = await RecentSearch.findAll({
              where: { user_id: authenticatedUserId },
              order: [['created_at', 'ASC']],
              limit: 5
            });
            
            // If user has 5 searches, delete the oldest one (FIFO)
            if (existingSearches.length >= 5) {
              await RecentSearch.destroy({
                where: { 
                  id: existingSearches[0].id 
                }
              });
            }
            
            // Create new search record
            await RecentSearch.create({
              user_id: authenticatedUserId,
              search_type: searchType,
              search_string: searchString
            });
          }
        } catch (searchError) {
          // Don't fail the request if saving search fails, just log it
          console.error('Error saving recent search:', searchError);
        }
      }

      return res.status(200).json(singleResponse);
    }

    // Multiple SKUs: return structured response
    const response = {
      success: true,
      message: `Found data for ${results.length} SKU(s), ${notFoundSKUs.length} SKU(s) not found`,
      data: results,
      notFound: notFoundSKUs,
      summary: {
        total: skuList.length,
        found: results.length,
        notFound: notFoundSKUs.length
      }
    };

    // Save search to recent searches (only if user is authenticated and not from recent searches page or download-extract)
    if (!isFromRecentSearches && !isFromDownloadExtract) {
      try {
        const authenticatedUserId = req.user?.id || req.user?.userId;
        if (authenticatedUserId) {
          // Determine search type
          
          const searchType = skus && Array.isArray(skus) ? SKU_SEARCH_TYPE.MULTIPLE : SKU_SEARCH_TYPE.SINGLE;
          
          // Create search string
          const searchString = skuList.join(', ');
          
          // Check how many searches the user has
          const existingSearches = await RecentSearch.findAll({
            where: { user_id: authenticatedUserId },
            order: [['created_at', 'ASC']],
            limit: 5
          });
          
          // If user has 5 searches, delete the oldest one (FIFO)
          if (existingSearches.length >= 5) {
            await RecentSearch.destroy({
              where: { 
                id: existingSearches[0].id 
              }
            });
          }
          
          // Create new search record
          await RecentSearch.create({
            user_id: authenticatedUserId,
            search_type: searchType,
            search_string: searchString
          });
        }
      } catch (searchError) {
        // Don't fail the request if saving search fails, just log it
        console.error('Error saving recent search:', searchError);
      }
    }

    res.status(200).json(response);

  } catch (error) {
    console.error('Error filtering items by SKU:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

/**
 * Get recent searches for authenticated user
 * GET /recent-searches
 * Returns: Array of recent searches (max 5, ordered by created_at DESC)
 */
router.get('/recent-searches', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const authenticatedUserId = req.user?.id || req.user?.userId;

    if (!authenticatedUserId) {
      return res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
    }

    // Get recent searches (most recent first, limit 5)
    const recentSearches = await RecentSearch.findAll({
      where: { user_id: authenticatedUserId },
      order: [['created_at', 'DESC']],
      limit: 5,
      attributes: ['id', 'search_type', 'search_string', 'created_at']
    });

    res.status(200).json({
      success: true,
      message: `Found ${recentSearches.length} recent search(es)`,
      data: recentSearches
    });

  } catch (error) {
    console.error('Error fetching recent searches:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

/**
 * Save selected view for an upload
 * POST /save-selected-view
 * Body: { uploadId, selectedColumns, viewType: 'single' | 'multiple' | 'download-extract' }
 */
router.post('/save-selected-view', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const { uploadId, selectedColumns, viewType = VIEW_TYPE.SINGLE } = req.body;

    // Get effective userID (supplier ID for VIEWER, own ID for others)
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'userID is required'
      });
    }

    if (!uploadId) {
      return res.status(400).json({
        success: false,
        error: 'uploadId is required'
      });
    }

    if (!selectedColumns || !Array.isArray(selectedColumns) || selectedColumns.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'selectedColumns must be a non-empty array'
      });
    }

    // Validate viewType
    if (!VALID_VIEW_TYPES.includes(viewType)) {
      return res.status(400).json({
        success: false,
        error: `viewType must be one of: ${VALID_VIEW_TYPES.join(', ')}`
      });
    }

    // Verify upload exists and belongs to user (or supplier for VIEWER)
    const upload = await dataUploadedToCollection.findOne({
      _id: new mongoose.Types.ObjectId(uploadId),
      userID: effectiveUserID
    });

    if (!upload) {
      return res.status(404).json({
        success: false,
        error: 'Upload not found or does not belong to user'
      });
    }

    // Use upsert to create or update the selected view
    // Store with the actual authenticated user's ID (not effectiveUserID) so each viewer has their own views
    const authenticatedUserId = req.user?.id || req.user?.userId;
    
    // Build update object based on viewType
    const updateFields = {
      userID: authenticatedUserId,
      uploadId: new mongoose.Types.ObjectId(uploadId)
    };
    
    if (viewType === VIEW_TYPE.SINGLE) {
      updateFields.singleSKUSelectedColumns = selectedColumns;
    } else if (viewType === VIEW_TYPE.MULTIPLE) {
      updateFields.multipleSKUSelectedColumns = selectedColumns;
    } else if (viewType === VIEW_TYPE.DOWNLOAD_EXTRACT) {
      updateFields.downloadExtractColumns = selectedColumns;
    }
    
    const selectedView = await SelectedView.findOneAndUpdate(
      { userID: authenticatedUserId, uploadId: new mongoose.Types.ObjectId(uploadId) },
      updateFields,
      { upsert: true, new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: `Selected view saved successfully for ${viewType} SKU view`,
      data: selectedView
    });

  } catch (error) {
    console.error('Error saving selected view:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

/**
 * Get full extract data from latest upload (all rows, no SKU filtering)
 * GET /get-full-extract
 * Returns: All data from the latest upload with headers
 */
router.get('/get-full-extract', requireAuth, checkUserStatus, async (req, res) => {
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

    // Get all rows from the upload (no SKU filtering)
    const allRows = (upload.processedData?.processed?.data || [])
      .map(row => ({ rowIndex: row.rowIndex, data: row.data }));

    const response = {
      success: true,
      message: `Found ${allRows.length} row(s) in latest upload`,
      data: [{
        sku: 'ALL',
        uploadId: upload._id.toString(),
        headers: upload.headers,
        matchingRows: allRows
      }]
    };

    res.status(200).json(response);

  } catch (error) {
    console.error('Error fetching full extract:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

export default router;
