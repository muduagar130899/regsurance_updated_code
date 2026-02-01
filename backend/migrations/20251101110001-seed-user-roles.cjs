"use strict";

// USER_ROLES constants (hardcoded to avoid ES module import issues in CommonJS migration)
const USER_ROLES = {
  SUPERADMIN: "SUPERADMIN",
  SUPPLIER: "SUPPLIER",
  END_USER: "VIEWER",
};

const DEFAULT_ROLE_METADATA = {
  [USER_ROLES.SUPERADMIN]: "Has all system access",
  [USER_ROLES.SUPPLIER]: "Has permission to upload data, create and assign their own client",
  [USER_ROLES.END_USER]: "Can only view data, this user will be created by supplier",
};

const REQUIRED_ROLES = Object.keys(DEFAULT_ROLE_METADATA);

module.exports = {
  up: async (queryInterface) => {
    const tableDescription = await queryInterface
      .describeTable("user_roles")
      .catch(() => null);

    if (!tableDescription) {
      console.log(
        "⚠️  Table 'user_roles' does not exist, skipping data insertion. Please run table creation migration first."
      );
      return;
    }

    const [existingRoles] = await queryInterface.sequelize.query(
      `SELECT role FROM "user_roles"`
    );

    const existingRoleNames = new Set(
      existingRoles.map((record) => String(record.role))
    );

    const now = new Date();
    const rolesToInsert = REQUIRED_ROLES.filter(
      (role) => !existingRoleNames.has(role)
    ).map((role) => ({
      role,
      description: DEFAULT_ROLE_METADATA[role],
      created_at: now,
      updated_at: now,
    }));

    if (rolesToInsert.length === 0) {
      console.log(
        "ℹ️  All default roles already exist in 'user_roles' table, skipping insertion"
      );
      return;
    }

    try {
      await queryInterface.bulkInsert("user_roles", rolesToInsert);
      console.log(
        `✅ Inserted ${rolesToInsert.length} default role(s) into 'user_roles' table`
      );
      rolesToInsert.forEach((role) => {
        console.log(`   - ${role.role}: ${role.description}`);
      });
    } catch (error) {
      console.error("❌ Error inserting default roles:", error.message);
      throw error;
    }
  },

  down: async (queryInterface) => {
    const tableDescription = await queryInterface
      .describeTable("user_roles")
      .catch(() => null);

    if (!tableDescription) {
      console.log("ℹ️  Table 'user_roles' does not exist, skipping rollback");
      return;
    }

    try {
      await queryInterface.bulkDelete("user_roles", {
        role: REQUIRED_ROLES,
      });
      console.log("✅ Removed default roles from 'user_roles' table");
    } catch (error) {
      console.error("❌ Error removing default roles:", error.message);
    }
  },
};
