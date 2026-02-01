import express from "express";
import { GLOBAL_ENV, USER_ROLES, sendAccountCreationEmail } from "common-library";
import { User, UserRole } from "../orm.js";
import { requireAuth } from "./auth.js";
import { checkUserStatus, invalidateUserStatusCache } from "../middleware/checkUserStatus.js";

const router = express.Router();

const isSuperAdminModeEnabled =
  GLOBAL_ENV?.FEATURE_FLAGS?.SUPERADMIN_MODE === true;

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
];

const toUpper = (value) => (typeof value === "string" ? value.toUpperCase() : String(value || "").toUpperCase());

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
});

const getRoleByCode = async (role) =>
  UserRole.findOne({
    where: { role },
  });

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
 * POST /api/end-users
 * Create a new end user (VIEWER role) for the authenticated supplier
 */
router.post("/create-user", requireAuth, checkUserStatus, async (req, res) => {
  try {
    const { email, status, name, subscriptionStartDate, subscriptionEndDate, supplierId } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        error: "Email is required",
      });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        error: "Invalid email address",
      });
    }

    // Check if user is super admin
    const userRoles = Array.isArray(req.user?.roles) ? req.user.roles : [];
    const isSuperAdmin = isSuperAdminModeEnabled && userRoles.includes(SUPERADMIN_ROLE);

    let targetSupplierId;

    // If super admin and supplierId provided, use it; otherwise use ensureSupplierContext
    if (isSuperAdmin && supplierId) {
      const parsedSupplierId = parseNumericId(supplierId);
      if (parsedSupplierId === null) {
        return res.status(400).json({
          success: false,
          error: "Invalid supplier ID",
        });
      }

      // Verify the supplier exists and has SUPPLIER role
      const supplierRole = await getRoleByCode(SUPPLIER_ROLE);
      if (!supplierRole) {
        return res.status(500).json({
          success: false,
          error: "SUPPLIER role not found in database. Please run migrations.",
        });
      }

      const supplier = await User.findOne({
        where: { id: parsedSupplierId, userRoleId: supplierRole.id },
        attributes: ['id', 'subscriptionStartDate', 'subscriptionEndDate', 'status'],
      });

      if (!supplier) {
        return res.status(404).json({
          success: false,
          error: "Supplier not found or invalid",
        });
      }

      targetSupplierId = parsedSupplierId;
    } else {
    const supplierContext = await ensureSupplierContext(req, res);
    if (!supplierContext) {
      return;
      }
      targetSupplierId = supplierContext.supplierId;
    }

    // Get supplier's subscription dates for validation
    const supplier = await User.findByPk(targetSupplierId, {
      attributes: ['id', 'name', 'subscriptionStartDate', 'subscriptionEndDate'],
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        error: "Supplier not found",
      });
    }

    // Validate subscription dates if provided, otherwise use supplier's dates as default
    let finalStartDate = subscriptionStartDate;
    let finalEndDate = subscriptionEndDate;

    // If dates not provided, use supplier's subscription dates as default
    if (!subscriptionStartDate && !subscriptionEndDate) {
      if (supplier.subscriptionStartDate && supplier.subscriptionEndDate) {
        finalStartDate = supplier.subscriptionStartDate;
        finalEndDate = supplier.subscriptionEndDate;
      }
    } else {
      // If only one date is provided, require both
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

    // Check if email already exists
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
      createdByUserId: targetSupplierId,
      name: resolvedName,
      email: normalizedEmail,
      status: statusValue,
    };

    // Add subscription dates (use final dates which may be from supplier defaults)
    if (finalStartDate) {
      userData.subscriptionStartDate = new Date(finalStartDate);
    }
    if (finalEndDate) {
      userData.subscriptionEndDate = new Date(finalEndDate);
    }

    const createdUser = await User.create(userData);

    // Invalidate cache for newly created user
    invalidateUserStatusCache(createdUser.id);

    await createdUser.reload({ attributes: END_USER_ATTRIBUTES });

    // Send account creation email
    await sendAccountCreationEmail({
      toEmail: normalizedEmail,
      recipientName: resolvedName,
      invitedByName: supplier.name || "RegSurance Team",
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

/**
 * GET /api/end-users
 * Get all end users created by the authenticated supplier
 */
router.get("/get-users", requireAuth, checkUserStatus, async (req, res) => {
  try {
    const supplierContext = await ensureSupplierContext(req, res);
    if (!supplierContext) {
      return;
    }

    const viewerRole = await getViewerRoleOrRespond(res);
    if (!viewerRole) {
      return;
    }

    // Get pagination params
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

/**
 * PATCH /api/end-users/:id
 * Update end user status
 */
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

    const statusValue = parseStatusToSmallInt(req.body?.status, Number(endUser.status) === 1 ? 1 : 0);
    await endUser.update({ status: statusValue });
    await endUser.reload({ attributes: END_USER_ATTRIBUTES });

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

router.patch("/:id", requireAuth, checkUserStatus, updateEndUserStatus);
router.patch("/update-end-user-status/:id", requireAuth, checkUserStatus, updateEndUserStatus);

/**
 * DELETE /api/end-users/:id
 * Delete an end user
 */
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

router.delete("/:id", requireAuth, checkUserStatus, deleteEndUser);
router.delete("/delete-end-user/:id", requireAuth, checkUserStatus, deleteEndUser);

export default router;
