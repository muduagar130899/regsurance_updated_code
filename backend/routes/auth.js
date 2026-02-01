import express from "express";
import passport from "passport";
import { User, UserRole } from "../orm";
import { 
  GLOBAL_ENV, 
  sendOTPEmail, 
  ERROR_MESSAGES, 
  getAccountInactiveNotification,
  getSubscriptionExpiredNotification,
  getSubscriptionNotStartedNotification,
  getUserUnavailableNotification,
  getUserNotFoundNotification,
  getEmailRequiredNotification,
  getEmailAndOTPRequiredNotification,
  getInvalidOTPNotification,
  getExpiredOTPNotification,
  getOTPSentSuccessNotification,
  getOTPVerifiedSuccessNotification,
  getErrorSendingOTPNotification,
  getErrorVerifyingOTPNotification,
  getErrorLoggingInNotification,
  getErrorLoggingOutNotification,
  getUserNotAuthenticatedNotification,
} from "common-library";
import { createErrorResponse, createSuccessResponse } from "common-library";

const router = express.Router();

const isSuperAdminModeEnabled =
  GLOBAL_ENV?.FEATURE_FLAGS?.SUPERADMIN_MODE === true;

// Middleware to check if user is authenticated
export const requireAuth = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  const notification = getUserNotAuthenticatedNotification();
  res.status(401).json({
    ...createErrorResponse(notification, 401),
    authenticated: false,
  });
};

// Send OTP
router.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      const notification = getEmailRequiredNotification();
      return res.status(400).json(createErrorResponse(notification, 400));
    }

    // Find existing user
    const user = await User.findOne({
      where: { email },
      include: [
        {
          model: UserRole,
          as: "userRole",
          attributes: ["id", "role"],
        },
      ],
    });

    if (!user) {
      const notification = getUserUnavailableNotification();
      return res.status(404).json(createErrorResponse(notification, 404));
    }

    const baseRoleName = user.userRole?.role ?? null;

    // Check account status
    if (!isSuperAdminModeEnabled && Number(user.status) === 0) {
      const notification = getAccountInactiveNotification(baseRoleName);
      return res.status(403).json(createErrorResponse(notification, 403));
    }

    // Check subscription expiry
    if (user.subscriptionEndDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const endDate = new Date(user.subscriptionEndDate);
      endDate.setHours(0, 0, 0, 0);

      if (endDate < today) {
        const notification = getSubscriptionExpiredNotification();
        return res.status(403).json(createErrorResponse(notification, 403));
      }
    }

    // Check subscription start date
    if (user.subscriptionStartDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const startDate = new Date(user.subscriptionStartDate);
      startDate.setHours(0, 0, 0, 0);

      if (startDate > today) {
        const notification = getSubscriptionNotStartedNotification();
        return res.status(403).json(createErrorResponse(notification, 403));
      }
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    // Update user with OTP
    await user.update({
      otp,
      otpExpiry,
    });

    // Send OTP via email
    // await sendOTPEmail(email, otp);
    if (GLOBAL_ENV.ENV.NODE_ENV !== "LOCAL") {
      await sendOTPEmail(email, otp);
    } else {
      console.log("📩 OTP (LOCAL MODE):", otp);
    }
    


    // For success responses, we can return notification metadata or just success
    // Since this is a success case, we'll return notification metadata for consistency
    const otpForMessage = GLOBAL_ENV?.ENV?.NODE_ENV === 'LOCAL' ? otp : undefined;
    const notification = getOTPSentSuccessNotification(otpForMessage);
    res.json({
      success: true,
      notification
    });
  } catch (error) {
    console.error("Error sending OTP:", error);
    const notification = getErrorSendingOTPNotification();
    res.status(500).json(createErrorResponse(notification, 500));
  }
});

// Verify OTP
router.post("/verify-otp", async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      const notification = getEmailAndOTPRequiredNotification();
      return res.status(400).json(createErrorResponse(notification, 400));
    }

    // Find user and verify OTP
    const user = await User.findOne({
      where: { email },
      include: [
        {
          model: UserRole,
          as: "userRole",
          attributes: ["id", "role"],
        },
        {
          model: User,
          as: "createdBy",
          attributes: ["id", "email", "name"],
        },
      ],
    });

    if (!user) {
      const notification = getUserNotFoundNotification();
      return res.status(401).json(createErrorResponse(notification, 401));
    }

    // Check if OTP is valid and not expired
    if (user.otp !== otp) {
      const notification = getInvalidOTPNotification();
      return res.status(401).json(createErrorResponse(notification, 401));
    }

    if (user.otpExpiry < new Date()) {
      const notification = getExpiredOTPNotification();
      return res.status(401).json(createErrorResponse(notification, 401));
    }

    // Check account status
    if (!isSuperAdminModeEnabled && Number(user.status) === 0) {
      const baseRoleName = user.userRole?.role ?? null;
      const notification = getAccountInactiveNotification(baseRoleName);
      return res.status(403).json(createErrorResponse(notification, 403));
    }

    // Check subscription expiry
    if (user.subscriptionEndDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const endDate = new Date(user.subscriptionEndDate);
      endDate.setHours(0, 0, 0, 0);

      if (endDate < today) {
        const notification = getSubscriptionExpiredNotification();
        return res.status(403).json(createErrorResponse(notification, 403));
      }
    }

    // Check subscription start date
    if (user.subscriptionStartDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const startDate = new Date(user.subscriptionStartDate);
      startDate.setHours(0, 0, 0, 0);

      if (startDate > today) {
        const notification = getSubscriptionNotStartedNotification();
        return res.status(403).json(createErrorResponse(notification, 403));
      }
    }

    // Clear the OTP and expiry after successful verification
    await user.update({
      otp: null,
      otpExpiry: null,
      status: 1,
    });

    const baseRoleName = user.userRole?.role
      ? String(user.userRole.role).toLowerCase()
      : null;
    const normalizedRoles = [];
    if (isSuperAdminModeEnabled) {
      normalizedRoles.push("superadmin");
    }
    if (baseRoleName) {
      const lowerBaseRole = String(baseRoleName).toLowerCase();
      if (!normalizedRoles.includes(lowerBaseRole)) {
        normalizedRoles.push(lowerBaseRole);
      }
    }
    user.setDataValue("roles", normalizedRoles);
    user.setDataValue(
      "role",
      isSuperAdminModeEnabled
        ? "superadmin"
        : baseRoleName
        ? String(baseRoleName).toLowerCase()
        : null
    );

    // Log the user in
    req.logIn(user, async (err) => {
      if (err) {
        console.error("Login error:", err);
        const notification = getErrorLoggingInNotification();
        return res.status(500).json(createErrorResponse(notification, 500));
      }

      // Log login activity
      const { logUserActivity, USER_ACTIVITY_TYPE } = await import('./logActivityHelpers.js');
      await logUserActivity(user.id, USER_ACTIVITY_TYPE.LOGIN, null);

      const plain = user.get({ plain: true });
      const notification = getOTPVerifiedSuccessNotification();
      
      // Format user data to match /auth/refresh response structure
      const formattedUser = {
        id: plain.id,
        name: plain.name,
        subscriptionStartDate: plain.subscriptionStartDate,
        subscriptionEndDate: plain.subscriptionEndDate,
        role: isSuperAdminModeEnabled
            ? "superadmin"
            : baseRoleName
            ? String(baseRoleName).toLowerCase()
            : null,
      };
      
      res.json({
        success: true,
        notification,
        data: {
          user: formattedUser,
          authenticated: true,
        },
      });
    });
  } catch (error) {
    console.error("Error verifying OTP:", error);
    const notification = getErrorVerifyingOTPNotification();
    res.status(500).json(createErrorResponse(notification, 500));
  }
});

// Google OAuth routes
router.get("/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
  })
);

router.get("/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/",
    session: true,
  }),
  async (req, res) => {
    try {
      // User is authenticated at this point
      if (!req.isAuthenticated() || !req.user) {
        console.error("Google OAuth callback: User not authenticated");
        const redirectUri = process.env.REDIRECT_URI || "http://localhost:5173";
        return res.redirect(`${redirectUri}/?error=not_authenticated`);
      }
      
      console.log("Google OAuth callback: User authenticated:", req.user.email);

      // Get user data similar to /auth/refresh
      const userData = req.user.toJSON();
      delete userData.password; // Remove sensitive data
      
      const serializedRoles = Array.isArray(userData.roles)
        ? userData.roles.map((role) => String(role).toLowerCase())
        : [];

      const hasSuperAdminOverride = isSuperAdminModeEnabled;

      if (hasSuperAdminOverride && !serializedRoles.includes("superadmin")) {
        serializedRoles.unshift("superadmin");
      }

      const primaryRole = hasSuperAdminOverride
        ? "superadmin"
        : req.user?.userRole?.role != null
        ? String(req.user.userRole.role).toLowerCase()
        : serializedRoles[0] ?? null;

      if (serializedRoles.length === 0 && primaryRole) {
        userData.roles = [primaryRole];
      } else if (serializedRoles.length > 0) {
        userData.roles = serializedRoles;
      } else {
        userData.roles = [];
      }

      if (primaryRole) {
        userData.role = primaryRole;
      }

      // Redirect to frontend with user data in session
      // The frontend will call /auth/refresh to get this data
      const redirectUri = process.env.REDIRECT_URI || "http://localhost:5173";
      const baseUrl = `${redirectUri}/auth/callback`;
      
      console.log("Google OAuth callback successful, redirecting to:", baseUrl);
      
      // Mark session as modified to ensure it's saved
      req.session.touch();
      
      // Redirect immediately - session will be saved automatically by express-session
      // Using 302 redirect with full URL
      res.redirect(302, baseUrl);
    } catch (error) {
      console.error("Error in Google OAuth callback:", error);
      const redirectUri = process.env.REDIRECT_URI || "http://localhost:5173";
      res.redirect(`${redirectUri}/?error=callback_error`);
    }
  }
);

// Session management routes
router.get("/refresh", async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.json({
      authenticated: false,
      message: "No active session",
      timestamp: new Date().toISOString(),
    });
  }

  try {
    // Reload user with role association and createdBy to ensure we have latest data
    const freshUser = await User.findByPk(req.user.id, {
      include: [
        {
          model: UserRole,
          as: "userRole",
          attributes: ["id", "role"],
        },
        {
          model: User,
          as: "createdBy",
          attributes: ["id", "email", "name"],
        },
      ],
    });

    if (!freshUser) {
      return res.json({
        authenticated: false,
        message: "No active session",
        timestamp: new Date().toISOString(),
      });
    }

    const plain = freshUser.get({ plain: true });
    const serializedRoles = Array.isArray(plain.roles)
      ? plain.roles.map((role) => String(role).toLowerCase())
      : [];

    const hasSuperAdminOverride = isSuperAdminModeEnabled;

    const primaryRole = hasSuperAdminOverride
      ? "superadmin"
        : freshUser?.userRole?.role != null
        ? String(freshUser.userRole.role).toLowerCase()
      : serializedRoles[0] ?? null;

    // Build roles array ensuring primaryRole (and superadmin override) are present and first
    const roles = [];
    if (hasSuperAdminOverride) {
      roles.push("superadmin");
    }
    if (primaryRole && !roles.includes(primaryRole)) {
      roles.push(primaryRole);
    }
    for (const r of serializedRoles) {
      if (!roles.includes(r)) {
        roles.push(r);
      }
    }

    // Format user data to match users.js response structure
    const formattedUser = {
      id: plain.id,
      name: plain.name,
      email: plain.email,
      status: plain.status,
      firstName: plain.firstName,
      lastName: plain.lastName,
      displayName: plain.displayName,
      subscriptionStartDate: plain.subscriptionStartDate,
      subscriptionEndDate: plain.subscriptionEndDate,
      role: primaryRole || null,
      createdBy: plain.createdBy
        ? {
            id: plain.createdBy.id,
            email: plain.createdBy.email,
            name: plain.createdBy.name,
          }
        : null,
      createdAt: plain.createdAt,
    };

  return res.json({
    authenticated: true,
    user: formattedUser,
    timestamp: new Date().toISOString(),
  });
  } catch (error) {
    console.error("Error refreshing session:", error);
    return res.json({
      authenticated: false,
      message: "Failed to refresh session",
      timestamp: new Date().toISOString(),
    });
  }
});

router.get("/logout", async (req, res) => {
  const userId = req.user?.id || req.user?.userId;
  
  req.logout(async (err) => {
    if (err) {
      const notification = getErrorLoggingOutNotification();
      return res.status(500).json({
        ...createErrorResponse(notification, 500),
        error: err.message,
      });
    }

    // Log logout activity
    if (userId) {
      const { logUserActivity, USER_ACTIVITY_TYPE } = await import('./logActivityHelpers.js');
      await logUserActivity(userId, USER_ACTIVITY_TYPE.LOGOUT, null);
    }

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
      timestamp: new Date().toISOString(),
    });
  });
});

export default router;
