import express from "express";
import { Op } from "sequelize";
import { normalizeUserRole, USER_ROLE_VALUES } from "common-library";
import { validateRegsuranceUser } from "../middleware/regsuranceUserValidators.js";
import { User, UserRole } from "../orm";

const router = express.Router();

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

const requireAuth = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({
    authenticated: false,
    message: "Please log in to access this resource",
    timestamp: new Date().toISOString(),
  });
};

// Get all users with optional role filter
router.post("/getUsers", requireAuth, async (req, res) => {
  try {
    const { role, roleId, status, search } = req.body || {};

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

    const users = await User.findAll({
      where: whereClause,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: User,
          as: "createdBy",
          attributes: ["id", "email", "name"],
        },
      ],
    });
    const formattedUsers = users.map((user) => {
      const plain = user.get({ plain: true });
      return {
        ...plain,
        createdBy: plain.createdBy
          ? {
              id: plain.createdBy.id,
              email: plain.createdBy.email,
              name: plain.createdBy.name,
            }
          : null,
      };
    });
    res.json(formattedUsers);
  } catch (error) {
    console.log("error :: ", error);
    res.status(500).json({ error: "Failed to fetch users 123" });
  }
});

// Create new user
router.post("/", requireAuth, validateRegsuranceUser, async (req, res) => {
  try {
    const { name, email, status, role } = req.body;

    const statusValue = parseStatusToSmallInt(status, 0);

    const userData = {
      name,
      email,
      status: statusValue,
      roles: [role], // Ensure roles is set as array
    };

    console.log("userData : ", userData);

    const user = await User.create(userData);
    res.status(201).json(user);
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({ error: "Email already exists" });
    }
    res.status(500).json({ error: "Failed to create user" });
  }
});

// Update user
router.put("/:id", requireAuth, validateRegsuranceUser, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, status } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    console.log("status : ", status);
    const statusValue = parseStatusToSmallInt(status, Number(user.status) === 1 ? 1 : 0);
    await user.update({
      name,
      email,
      status: statusValue,
    });

    res.json(user);
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({ error: "Email already exists" });
    }
    res.status(500).json({ error: "Failed to update user" });
  }
});

// Delete user
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    await user.destroy();
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete user" });
  }
});

export default router;
