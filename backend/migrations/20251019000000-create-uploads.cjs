"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Check if table already exists before creating it (idempotent migration)
    const tableDescription = await queryInterface.describeTable("uploads").catch(() => null);
    
    if (tableDescription) {
      console.log("ℹ️  Table 'uploads' already exists, skipping creation");
      return;
    }

    try {
      await queryInterface.createTable("uploads", {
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
      },
      key_name: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: "S3 object key for the uploaded file",
      },
      processing_status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "PROCESSING",
        comment: "Status of file processing (PROCESSING, COMPLETED, FAILED)",
      },
      s3_meta: {
        type: Sequelize.JSON,
        allowNull: false,
        comment: "S3 metadata including originalName, mimeType, size, s3Url, s3Bucket",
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
      console.error("❌ Error creating 'uploads' table:", error.message);
      throw error;
    }

    // Add indexes for better performance
    try {
      await queryInterface.addIndex("uploads", ["user_id"]).catch(() => {});
      await queryInterface.addIndex("uploads", ["processing_status"]).catch(() => {});
      await queryInterface.addIndex("uploads", ["created_at"]).catch(() => {});
      console.log("✅ Created 'uploads' table with indexes");
    } catch (error) {
      console.error("❌ Error creating indexes:", error.message);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    // Check if table exists before dropping it (idempotent rollback)
    const tableDescription = await queryInterface.describeTable("uploads").catch(() => null);
    
    if (!tableDescription) {
      console.log("ℹ️  Table 'uploads' does not exist, skipping rollback");
      return;
    }

    try {
      await queryInterface.dropTable("uploads");
      console.log("✅ Dropped 'uploads' table");
    } catch (error) {
      console.error("❌ Error dropping 'uploads' table:", error.message);
      throw error;
    }
  },
};
