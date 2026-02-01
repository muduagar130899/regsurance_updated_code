"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Check if table already exists before creating it (idempotent migration)
    const tableDescription = await queryInterface.describeTable("recent_searches").catch(() => null);
    
    if (tableDescription) {
      console.log("ℹ️  Table 'recent_searches' already exists, skipping creation");
      return;
    }

    try {
      // Create ENUM type for search_type
      await queryInterface.sequelize.query(`
        DO $$ BEGIN
          CREATE TYPE "enum_recent_searches_search_type" AS ENUM ('SINGLE', 'MULTIPLE');
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);

      await queryInterface.createTable("recent_searches", {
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
          comment: "User who performed the search",
        },
        search_type: {
          type: Sequelize.ENUM('SINGLE', 'MULTIPLE'),
          allowNull: false,
          comment: "Type of search: SINGLE for single SKU, MULTIPLE for multiple SKUs",
        },
        search_string: {
          type: Sequelize.STRING,
          allowNull: false,
          comment: "The search string (SKU or comma-separated SKUs)",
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
      console.error("❌ Error creating 'recent_searches' table:", error.message);
      throw error;
    }

    // Add indexes for better performance
    try {
      await queryInterface.addIndex("recent_searches", ["user_id"]).catch(() => {});
      await queryInterface.addIndex("recent_searches", ["created_at"]).catch(() => {});
      await queryInterface.addIndex("recent_searches", ["user_id", "created_at"]).catch(() => {});
      console.log("✅ Created 'recent_searches' table with indexes");
    } catch (error) {
      console.error("❌ Error creating indexes:", error.message);
      throw error;
    }
  },

  down: async (queryInterface) => {
    // Check if table exists before dropping it (idempotent rollback)
    const tableDescription = await queryInterface.describeTable("recent_searches").catch(() => null);
    
    if (!tableDescription) {
      console.log("ℹ️  Table 'recent_searches' does not exist, skipping rollback");
      return;
    }

    try {
      await queryInterface.dropTable("recent_searches");
      
      // Drop ENUM type
      await queryInterface.sequelize.query(`
        DROP TYPE IF EXISTS "enum_recent_searches_search_type";
      `).catch(() => {});
      
      console.log("✅ Dropped 'recent_searches' table");
    } catch (error) {
      console.error("❌ Error dropping 'recent_searches' table:", error.message);
      throw error;
    }
  },
};

