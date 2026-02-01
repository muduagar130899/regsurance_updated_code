"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Check if table already exists before creating it (idempotent migration)
    const tableDescription = await queryInterface.describeTable("log_data_activities").catch(() => null);
    
    if (tableDescription) {
      console.log("ℹ️  Table 'log_data_activities' already exists, skipping creation");
      return;
    }

    try {
      // Create ENUM type for user_activity_type
      await queryInterface.sequelize.query(`
        DO $$ BEGIN
          CREATE TYPE "enum_log_data_activities_user_activity_type" AS ENUM ('UPLOAD', 'UPDATE', 'DOWNLOAD');
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);

      await queryInterface.createTable("log_data_activities", {
        id: {
          type: Sequelize.BIGINT,
          primaryKey: true,
          autoIncrement: true,
          allowNull: false,
        },
        user_id: {
          type: Sequelize.BIGINT,
          allowNull: false,
          references: {
            model: "users",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
          comment: "User who performed the data activity",
        },
        user_activity_type: {
          type: Sequelize.ENUM('UPLOAD', 'UPDATE', 'DOWNLOAD'),
          allowNull: false,
          comment: "Type of data activity performed",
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
      console.error("❌ Error creating 'log_data_activities' table:", error.message);
      throw error;
    }

    // Add indexes for better performance
    try {
      await queryInterface.addIndex("log_data_activities", ["user_id"]).catch(() => {});
      await queryInterface.addIndex("log_data_activities", ["user_activity_type"]).catch(() => {});
      await queryInterface.addIndex("log_data_activities", ["created_at"]).catch(() => {});
      await queryInterface.addIndex("log_data_activities", ["user_id", "created_at"]).catch(() => {});
      console.log("✅ Created 'log_data_activities' table with indexes");
    } catch (error) {
      console.error("❌ Error creating indexes:", error.message);
      throw error;
    }
  },

  down: async (queryInterface) => {
    // Check if table exists before dropping it (idempotent rollback)
    const tableDescription = await queryInterface.describeTable("log_data_activities").catch(() => null);
    
    if (!tableDescription) {
      console.log("ℹ️  Table 'log_data_activities' does not exist, skipping rollback");
      return;
    }

    try {
      await queryInterface.dropTable("log_data_activities");
      
      // Drop ENUM type
      await queryInterface.sequelize.query(`
        DROP TYPE IF EXISTS "enum_log_data_activities_user_activity_type";
      `).catch(() => {});
      
      console.log("✅ Dropped 'log_data_activities' table");
    } catch (error) {
      console.error("❌ Error dropping 'log_data_activities' table:", error.message);
      throw error;
    }
  },
};
