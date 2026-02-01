"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Check if table already exists before creating it (idempotent migration)
    const tableDescription = await queryInterface.describeTable("user_roles").catch(() => null);
    
    if (tableDescription) {
      console.log("ℹ️  Table 'user_roles' already exists, skipping creation");
      return;
    }

    try {
      await queryInterface.createTable("user_roles", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      role: {
        type: Sequelize.STRING(10),
        allowNull: false,
        unique: true,
      },
      description: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      });
    } catch (error) {
      console.error("❌ Error creating 'user_roles' table:", error.message);
      throw error;
    }

    // Add index on role for faster lookups
    try {
      await queryInterface.addIndex("user_roles", ["role"], {
        unique: true,
        name: "user_roles_role_unique",
      }).catch(() => {}); // Ignore if index already exists
      console.log("✅ Created 'user_roles' table");
    } catch (error) {
      console.error("❌ Error creating index:", error.message);
      throw error;
    }

    // Ensure users.user_role_id references user_roles.id
    const usersTable = await queryInterface.describeTable("users").catch(() => null);

    if (usersTable && usersTable.user_role_id) {
      const [constraints] = await queryInterface.sequelize
        .query(
          "SELECT conname FROM pg_constraint WHERE conname = 'users_user_role_id_fk'"
        )
        .catch(() => [null]);

      const constraintNames = Array.isArray(constraints)
        ? constraints.map((row) => row.conname)
        : [];

      if (!constraintNames.includes("users_user_role_id_fk")) {
        await queryInterface.addConstraint("users", {
          fields: ["user_role_id"],
          type: "foreign key",
          name: "users_user_role_id_fk",
          references: {
            table: "user_roles",
            field: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        }).catch(() => {});
      }
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeConstraint("users", "users_user_role_id_fk").catch(() => {});

    // Check if table exists before dropping it (idempotent rollback)
    const tableDescription = await queryInterface.describeTable("user_roles").catch(() => null);
    
    if (!tableDescription) {
      console.log("ℹ️  Table 'user_roles' does not exist, skipping rollback");
      return;
    }

    try {
      await queryInterface.dropTable("user_roles");
      console.log("✅ Dropped 'user_roles' table");
    } catch (error) {
      console.error("❌ Error dropping 'user_roles' table:", error.message);
      throw error;
    }
  },
};
