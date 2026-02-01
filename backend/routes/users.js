import express from "express";
import { Op } from "sequelize";
import {
  GLOBAL_ENV,
  USER_ROLE_VALUES,
  USER_ROLES,
  normalizeUserRole,
  sendAccountCreationEmail,
} from "common-library";
import { userValidation } from "../utils/userValidation.js";
import { User, UserRole } from "../orm";
import { requireAuth } from "./auth.js";
import { checkUserStatus, invalidateUserStatusCache } from "../middleware/checkUserStatus.js";
import { logUserActivity, USER_ACTIVITY_TYPE } from "./logActivityHelpers.js";

const router = express.Router();

const SUPPLIER_ROLE = USER_ROLES.SUPPLIER;
const VIEWER_ROLE = USER_ROLES.END_USER;
const SUPERADMIN_ROLE = USER_ROLES.SUPERADMIN;

const END_USER_ATTRIBUTES = [
  "id",
  "name",
  "email",
  "status",
  "createdAt",
  "updatedAt",
  "createdByUserId",
  "userRoleId",
  "subscriptionStartDate",
  "subscriptionEndDate",
];

const isSuperAdminModeEnabled = GLOBAL_ENV?.FEATURE_FLAGS?.SUPERADMIN_MODE === true;

const toUpper = (value) => typeof value === "string" ? value.toUpperCase() : String(value || "").toUpperCase();

const parseNumericId = (value) => {
  const parsed = Number.parseInt(String(value), 10);
  return Number.isNaN(parsed) ? null : parsed;
};

const parseStatusToSmallInt = (value, fallback = 0) => {
  if (typeof value === "number") {
    return value === 1 ? 1 : 0;
  }
  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["1", "true", "active"].includes(normalized)) return 1;
    if (["0", "false", "inactive"].includes(normalized)) return 0;
  }
  return fallback;
};

const mapEndUserResponse = (endUser, role = VIEWER_ROLE) => ({
  id: endUser.id,
  email: endUser.email,
  name: endUser.name,
  status: Number(endUser.status) === 1 ? "active" : "inactive",
  role: typeof role === "string" ? role : role?.role ?? VIEWER_ROLE,
  createdAt: endUser.createdAt,
  updatedAt: endUser.updatedAt,
  createdByUserId: endUser.createdByUserId,
  createdByEmail: endUser.createdBy?.email ?? null,
  createdByName: endUser.createdBy?.name ?? null,
  userRoleId: endUser.userRoleId,
  subscriptionStartDate: endUser.subscriptionStartDate 
    ? new Date(endUser.subscriptionStartDate).toISOString().split('T')[0] 
    : null,
  subscriptionEndDate: endUser.subscriptionEndDate 
    ? new Date(endUser.subscriptionEndDate).toISOString().split('T')[0] 
    : null,
});

const getRoleByCode = async (role) =>
  UserRole.findOne({
    where: { role },
  });

const resolveRoleRecord = async (roleValue) => {
  if (!roleValue || typeof roleValue !== "string") {
    return null;
  }

  const normalizedRole = normalizeUserRole(roleValue);
  if (!normalizedRole) {
    return null;
  }

  return UserRole.findOne({
    where: { role: normalizedRole },
  });
};

const parseCreatedByUserId = (user = {}) => {
  const sourceId =
    typeof user.id !== "undefined"
      ? user.id
      : typeof user.userId !== "undefined"
      ? user.userId
      : null;

  if (sourceId === null || typeof sourceId === "undefined") {
    return null;
  }

  const parsed = Number.parseInt(String(sourceId), 10);
  return Number.isNaN(parsed) ? null : parsed;
};

const ensureSupplierContext = async (req, res) => {
  const supplierRole = await getRoleByCode(SUPPLIER_ROLE);
  if (!supplierRole) {
    res.status(500).json({
      success: false,
      error: "SUPPLIER role not found in database. Please run migrations.",
    });
    return null;
  }

  const supplierIdRaw = req.user?.id;
  if (!supplierIdRaw) {
    res.status(400).json({
      success: false,
      error: "User ID is required",
    });
    return null;
  }

  const supplierId = parseNumericId(supplierIdRaw);
  if (supplierId === null) {
    res.status(400).json({
      success: false,
      error: "Invalid supplier identifier",
    });
    return null;
  }

  const supplierStatus =
    typeof req.user?.status !== "undefined"
      ? Number(req.user.status)
      : Number(req.user?.Status ?? req.user?.status ?? 0);

  // If SUPERADMIN_MODE is enabled, grant access regardless of role
  if (isSuperAdminModeEnabled) {
    return { supplierRole, supplierId };
  }

  const userRolesArray = Array.isArray(req.user?.roles)
    ? req.user.roles.map((role) => toUpper(role))
    : [];

  if (supplierStatus === 0) {
    res.status(403).json({
      success: false,
      error: "Inactive suppliers cannot manage end users",
    });
    return null;
  }

  const userRoleMatches =
    req.user?.userRoleId === supplierRole.id ||
    req.user?.userRole?.id === supplierRole.id ||
    toUpper(req.user?.userRole?.role) === SUPPLIER_ROLE ||
    userRolesArray.includes(SUPPLIER_ROLE);

  if (!userRoleMatches) {
    res.status(403).json({
      success: false,
      error: "Only suppliers can manage end users",
    });
    return null;
  }

  return { supplierRole, supplierId };
};

const getViewerRoleOrRespond = async (res) => {
  const viewerRole = await getRoleByCode(VIEWER_ROLE);
  if (!viewerRole) {
    res.status(500).json({
      success: false,
      error: "VIEWER role not found in database. Please run migrations.",
    });
    return null;
  }
  return viewerRole;
};

const findEndUserForSupplier = async ({ supplierId, endUserId, viewerRole }) =>
  User.findOne({
    where: {
      id: endUserId,
      createdByUserId: supplierId,
      userRoleId: viewerRole.id,
    },
    attributes: END_USER_ATTRIBUTES,
    include: [
      {
        model: User,
        as: "createdBy",
        attributes: ["id", "email", "name"],
      },
    ],
  });

/**
 * Managed users endpoint (for admins and suppliers to view their managed users)
 * @param req - Express request object
 * @param res - Express response object
 * @returns JSON response with managed users data
 */
router.post("/managed-users", requireAuth, async (req, res) => {
  try {
    const { role, roleId, status, search } = req.body || {};
    
    // Parse pagination parameters from query string (similar to end-users endpoint)
    const rawPage = Number.parseInt(String(req.query.page ?? "1"), 10);
    const rawLimit = Number.parseInt(String(req.query.limit ?? "10"), 10);
    const page = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;
    const limitCandidate = Number.isNaN(rawLimit) || rawLimit < 1 ? 10 : rawLimit;
    const limit = Math.min(limitCandidate, 100);
    const offset = (page - 1) * limit;

    const whereClause = {};
    let targetRoleRecord = null;

    if (roleId) {
      const roleRecord = await UserRole.findByPk(roleId);
      if (!roleRecord) {
        return res.status(400).json({ error: "Invalid role identifier" });
      }
      targetRoleRecord = roleRecord;
    } else if (role) {
      const normalizedRole = normalizeUserRole(role);
      if (normalizedRole) {
        targetRoleRecord = await UserRole.findOne({
          where: { role: normalizedRole },
        });
        if (!targetRoleRecord) {
          return res.status(400).json({ error: "Unsupported role filter" });
        }
      }
    }

    if (targetRoleRecord) {
      const targetRoleName = String(targetRoleRecord.role || "").toUpperCase();
      if (!USER_ROLE_VALUES.includes(targetRoleName)) {
        return res.status(400).json({ error: "Unsupported role filter" });
      }
      whereClause.userRoleId = targetRoleRecord.id;
    }

    if (typeof status !== "undefined") {
      const statusValue = parseStatusToSmallInt(status, null);
      if (statusValue !== null) {
        whereClause.status = statusValue;
      }
    }

    if (search && typeof search === "string" && search.trim().length > 0) {
      const normalizedSearch = `%${search.trim().toLowerCase()}%`;
      whereClause[Op.or] = [
        { name: { [Op.iLike]: normalizedSearch } },
        { email: { [Op.iLike]: normalizedSearch } },
      ];
    }

    const { count, rows } = await User.findAndCountAll({
      where: whereClause,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
      include: [
        {
          model: User,
          as: "createdBy",
          attributes: ["id", "email", "name"],
        },
      ],
    });

    const totalPages = Math.ceil(count / limit) || 1;

    const formattedUsers = rows.map((user) => {
      const plain = user.get({ plain: true });
      return {
        id: plain.id,
        name: plain.name,
        email: plain.email,
        status: plain.status,
        firstName: plain.firstName,
        lastName: plain.lastName,
        displayName: plain.displayName,
        subscriptionStartDate: plain.subscriptionStartDate,
        subscriptionEndDate: plain.subscriptionEndDate,
        createdBy: plain.createdBy
          ? {
              id: plain.createdBy.id,
              email: plain.createdBy.email,
              name: plain.createdBy.name,
            }
          : null,
        createdAt: plain.createdAt,
      };
    });

    res.json({
      success: true,
      data: formattedUsers,
      pagination: {
        currentPage: page,
        totalPages,
        totalUsers: count,
        usersPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.log("error :: ", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

router.post( "/create-supplier", requireAuth, checkUserStatus, userValidation, async (req, res) => {
    try {
      const { name, email, status, role, subscriptionStartDate, subscriptionEndDate } = req.body;

      const roleRecord = await resolveRoleRecord(role);
      if (!roleRecord) {
        return res
          .status(400)
          .json({ error: "Unsupported role. Please provide a valid role" });
      }

      if (!email || !email.trim()) {
        return res.status(400).json({ error: "Email is required" });
      }

      // Validate subscription dates if provided
      if (subscriptionStartDate && subscriptionEndDate) {
        const startDate = new Date(subscriptionStartDate);
        const endDate = new Date(subscriptionEndDate);
        
        if (isNaN(startDate.getTime())) {
          return res.status(400).json({ error: "Invalid subscription start date format" });
        }
        
        if (isNaN(endDate.getTime())) {
          return res.status(400).json({ error: "Invalid subscription end date format" });
        }
        
        if (endDate < startDate) {
          return res.status(400).json({ error: "Subscription end date must be after or equal to start date" });
        }
      } else if (subscriptionStartDate || subscriptionEndDate) {
        return res.status(400).json({ error: "Both subscription start date and end date must be provided together" });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existingUser = await User.findOne({
        where: { email: normalizedEmail },
      });
      if (existingUser) {
        return res.status(400).json({ error: "Email already exists" });
      }

      const resolvedName =
        typeof name === "string" && name.trim().length > 0
          ? name.trim()
          : normalizedEmail;

      const statusValue = parseStatusToSmallInt(status, 0);
      const createdByUserId = parseCreatedByUserId(req.user);

      const userData = {
        userRoleId: roleRecord.id,
        createdByUserId,
        name: resolvedName,
        email: normalizedEmail,
        status: statusValue,
      };

      // Add subscription dates if provided
      if (subscriptionStartDate) {
        userData.subscriptionStartDate = new Date(subscriptionStartDate);
      }
      if (subscriptionEndDate) {
        userData.subscriptionEndDate = new Date(subscriptionEndDate);
      }

      const user = await User.create(userData);

      // Invalidate cache for newly created user (though it won't be in cache yet, but good practice)
      invalidateUserStatusCache(user.id);

      // Log user creation
      const performedByUserId = req.user?.id || req.user?.userId;
      await logUserActivity(user.id, USER_ACTIVITY_TYPE.CREATE, performedByUserId);

      res.status(201).json(user);
    } catch (error) {
      console.error("Failed to create regsurance user:", error);
      if (error.name === "SequelizeUniqueConstraintError") {
        return res.status(400).json({ error: "Email already exists" });
      }
      if (error.name === "SequelizeForeignKeyConstraintError") {
        return res.status(400).json({ error: "Invalid role reference" });
      }
      res.status(500).json({ error: "Failed to create user" });
    }
  }
);

router.put( "/suppliers/:id", requireAuth, checkUserStatus, userValidation, async (req, res) => {
    try {
      const { id } = req.params;
      const { name, email, status, subscriptionStartDate, subscriptionEndDate } = req.body;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Validate subscription dates if provided
      if (subscriptionStartDate || subscriptionEndDate) {
        if (!subscriptionStartDate || !subscriptionEndDate) {
          return res.status(400).json({ error: "Both subscription start date and end date must be provided together" });
        }

        const startDate = new Date(subscriptionStartDate);
        const endDate = new Date(subscriptionEndDate);
        
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          return res.status(400).json({ error: "Invalid date format" });
        }
        
        if (endDate < startDate) {
          return res.status(400).json({ error: "Subscription end date must be after or equal to start date" });
        }
      }

      const oldStatus = Number(user.status) === 1 ? 1 : 0;
      const statusValue = parseStatusToSmallInt(status, oldStatus);
      
      const updateData = {
        name,
        email,
        status: statusValue,
      };

      // Add subscription dates if provided
      if (subscriptionStartDate) {
        updateData.subscriptionStartDate = new Date(subscriptionStartDate);
      }
      if (subscriptionEndDate) {
        updateData.subscriptionEndDate = new Date(subscriptionEndDate);
      }

      await user.update(updateData);

      // Invalidate cache for this user
      invalidateUserStatusCache(user.id);

      // Log user update
      const performedByUserId = req.user?.id || req.user?.userId;
      await logUserActivity(user.id, USER_ACTIVITY_TYPE.UPDATE, performedByUserId);

      // Log activation/deactivation if status changed
      if (oldStatus !== statusValue) {
        const activityType = statusValue === 1 ? USER_ACTIVITY_TYPE.ACTIVATE : USER_ACTIVITY_TYPE.DEACTIVATE;
        await logUserActivity(user.id, activityType, performedByUserId);
      }

      res.json(user);
    } catch (error) {
      if (error.name === "SequelizeUniqueConstraintError") {
        return res.status(400).json({ error: "Email already exists" });
      }
      res.status(500).json({ error: "Failed to update user" });
    }
  }
);

router.delete("/suppliers/:id", requireAuth, checkUserStatus, async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Log user deletion before destroying
    const performedByUserId = req.user?.id || req.user?.userId;
    await logUserActivity(user.id, USER_ACTIVITY_TYPE.DELETE, performedByUserId);

    await user.destroy();
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete user" });
  }
});

/**
 * End user routes
 */
router.post("/end-users", requireAuth, checkUserStatus, async (req, res) => {
  try {
    const { email, status, name, subscriptionStartDate, subscriptionEndDate } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        error: "Email is required",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        error: "Invalid email address",
      });
    }

    const supplierContext = await ensureSupplierContext(req, res);
    if (!supplierContext) {
      return;
    }

    // Get supplier's subscription dates for validation
    const supplier = await User.findByPk(supplierContext.supplierId, {
      attributes: ['id', 'subscriptionStartDate', 'subscriptionEndDate'],
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        error: "Supplier not found",
      });
    }

    // Validate subscription dates if provided
    if (subscriptionStartDate || subscriptionEndDate) {
      if (!subscriptionStartDate || !subscriptionEndDate) {
        return res.status(400).json({
          success: false,
          error: "Both subscription start date and end date must be provided together",
        });
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const endUserStartDate = new Date(subscriptionStartDate);
      endUserStartDate.setHours(0, 0, 0, 0);

      const endUserEndDate = new Date(subscriptionEndDate);
      endUserEndDate.setHours(0, 0, 0, 0);

      if (isNaN(endUserStartDate.getTime()) || isNaN(endUserEndDate.getTime())) {
        return res.status(400).json({
          success: false,
          error: "Invalid date format",
        });
      }

      if (endUserEndDate < endUserStartDate) {
        return res.status(400).json({
          success: false,
          error: "Subscription end date must be after or equal to start date",
        });
      }

      // Calculate minimum start date: supplier start date (if exists), otherwise today
      let minStartDate = today;
      if (supplier.subscriptionStartDate) {
        const supplierStartDate = new Date(supplier.subscriptionStartDate);
        supplierStartDate.setHours(0, 0, 0, 0);
        // Use supplier start date as minimum (allows past dates if supplier subscription started in past)
        minStartDate = supplierStartDate;
      }

      if (endUserStartDate < minStartDate) {
        const formattedDate = minStartDate.toISOString().split('T')[0];
        return res.status(400).json({
          success: false,
          error: `End user start date cannot be before ${formattedDate}`,
        });
      }

      // Check end date is not beyond supplier's end date
      if (supplier.subscriptionEndDate) {
        const supplierEndDate = new Date(supplier.subscriptionEndDate);
        supplierEndDate.setHours(0, 0, 0, 0);

        if (endUserEndDate > supplierEndDate) {
          const formattedDate = supplierEndDate.toISOString().split('T')[0];
          return res.status(400).json({
            success: false,
            error: `End user end date cannot be after ${formattedDate}`,
          });
        }
      }
    }

    const viewerRole = await getViewerRoleOrRespond(res);
    if (!viewerRole) {
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: "User with this email already exists",
      });
    }

    const resolvedName =
      typeof name === "string" && name.trim().length > 0
        ? name.trim()
        : normalizedEmail;

    const statusValue = parseStatusToSmallInt(status, 0);

    const userData = {
      userRoleId: viewerRole.id,
      createdByUserId: supplierContext.supplierId,
      name: resolvedName,
      email: normalizedEmail,
      status: statusValue,
    };

    // Add subscription dates if provided
    if (subscriptionStartDate) {
      userData.subscriptionStartDate = new Date(subscriptionStartDate);
    }
    if (subscriptionEndDate) {
      userData.subscriptionEndDate = new Date(subscriptionEndDate);
    }

    const createdUser = await User.create(userData);

    await createdUser.reload({ attributes: END_USER_ATTRIBUTES });

    // Log user creation
    const performedByUserId = req.user?.id || req.user?.userId;
    await logUserActivity(createdUser.id, USER_ACTIVITY_TYPE.CREATE, performedByUserId);

    await sendAccountCreationEmail({
      toEmail: normalizedEmail,
      recipientName: resolvedName,
      invitedByName: req.user?.name || "RegSurance Team",
    });

    res.status(201).json({
      success: true,
      message: "End user created successfully",
      data: mapEndUserResponse(createdUser, viewerRole),
    });
  } catch (error) {
    console.error("Error creating end user:", error);

    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({
        success: false,
        error: "User with this email already exists",
      });
    }

    if (error.name === "SequelizeForeignKeyConstraintError") {
      return res.status(400).json({
        success: false,
        error: "Invalid user or role reference",
      });
    }

    res.status(500).json({
      success: false,
      error: "Internal server error",
      details: error.message,
    });
  }
});

router.get("/end-users", requireAuth, checkUserStatus, async (req, res) => {
  try {
    const supplierContext = await ensureSupplierContext(req, res);
    if (!supplierContext) {
      return;
    }

    const viewerRole = await getViewerRoleOrRespond(res);
    if (!viewerRole) {
      return;
    }

    const rawPage = Number.parseInt(String(req.query.page ?? "1"), 10);
    const rawLimit = Number.parseInt(String(req.query.limit ?? "10"), 10);
    const page = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;
    const limitCandidate = Number.isNaN(rawLimit) || rawLimit < 1 ? 10 : rawLimit;
    const limit = Math.min(limitCandidate, 100);
    const offset = (page - 1) * limit;

    const statusParam = req.query.status;
    const hasStatusFilter = typeof statusParam !== "undefined";
    const statusFilter = hasStatusFilter
      ? parseStatusToSmallInt(statusParam, null)
      : null;

    const userWhereClause = {
      createdByUserId: supplierContext.supplierId,
      userRoleId: viewerRole.id,
      ...(typeof statusFilter === "number" ? { status: statusFilter } : {}),
    };

    const { count, rows } = await User.findAndCountAll({
      where: userWhereClause,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
      attributes: END_USER_ATTRIBUTES,
      include: [
        {
          model: User,
          as: "createdBy",
          attributes: ["id", "email", "name"],
        },
      ],
    });

    const totalPages = Math.ceil(count / limit) || 1;

    res.json({
      success: true,
      data: rows.map((endUser) => mapEndUserResponse(endUser, viewerRole)),
      pagination: {
        currentPage: page,
        totalPages,
        totalUsers: count,
        usersPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching end users:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      details: error.message,
    });
  }
});

const updateEndUserStatus = async (req, res) => {
  try {
    const supplierContext = await ensureSupplierContext(req, res);
    if (!supplierContext) {
      return;
    }

    const viewerRole = await getViewerRoleOrRespond(res);
    if (!viewerRole) {
      return;
    }

    const endUserId = parseNumericId(req.params.id);
    if (endUserId === null) {
      return res.status(400).json({
        success: false,
        error: "Invalid end user identifier",
      });
    }

    const endUser = await findEndUserForSupplier({
      supplierId: supplierContext.supplierId,
      endUserId,
      viewerRole,
    });

    if (!endUser) {
      return res.status(404).json({
        success: false,
        error: "End user not found or you don't have permission to update it",
      });
    }

    const oldStatus = Number(endUser.status) === 1 ? 1 : 0;
    const statusValue = parseStatusToSmallInt(
      req.body?.status,
      oldStatus
    );
    await endUser.update({ status: statusValue });
    await endUser.reload({ attributes: END_USER_ATTRIBUTES });

    // Log activation/deactivation if status changed
    if (oldStatus !== statusValue) {
      const performedByUserId = req.user?.id || req.user?.userId;
      const activityType = statusValue === 1 ? USER_ACTIVITY_TYPE.ACTIVATE : USER_ACTIVITY_TYPE.DEACTIVATE;
      await logUserActivity(endUser.id, activityType, performedByUserId);
    }

    res.json({
      success: true,
      message: "End user status updated successfully",
      data: mapEndUserResponse(endUser, viewerRole),
    });
  } catch (error) {
    console.error("Error updating end user status:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      details: error.message,
    });
  }
};

router.patch("/end-users/:id/status", requireAuth, updateEndUserStatus);

const deleteEndUser = async (req, res) => {
  try {
    const supplierContext = await ensureSupplierContext(req, res);
    if (!supplierContext) {
      return;
    }

    const viewerRole = await getViewerRoleOrRespond(res);
    if (!viewerRole) {
      return;
    }

    const endUserId = parseNumericId(req.params.id);
    if (endUserId === null) {
      return res.status(400).json({
        success: false,
        error: "Invalid end user identifier",
      });
    }

    const endUser = await findEndUserForSupplier({
      supplierId: supplierContext.supplierId,
      endUserId,
      viewerRole,
    });

    if (!endUser) {
      return res.status(404).json({
        success: false,
        error: "End user not found or you don't have permission to delete it",
      });
    }

    // Log user deletion before destroying
    const performedByUserId = req.user?.id || req.user?.userId;
    await logUserActivity(endUser.id, USER_ACTIVITY_TYPE.DELETE, performedByUserId);

    await endUser.destroy();

    res.json({
      success: true,
      message: "End user deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting end user:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      details: error.message,
    });
  }
};

router.delete("/end-users/:id", requireAuth, checkUserStatus, deleteEndUser);

export default router;
