'use strict';

const USERS_TABLE = 'users';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const tableDescription = await queryInterface.describeTable(USERS_TABLE).catch(() => null);

    if (!tableDescription) {
      console.log("ℹ️  Table 'users' does not exist, skipping migration");
      return;
    }

    try {
      // Check if columns already exist
      const columns = await queryInterface.describeTable(USERS_TABLE);
      
      if (columns.subscription_start_date && columns.subscription_end_date) {
        console.log("ℹ️  Subscription date columns already exist, skipping migration");
        return;
      }

      // Add subscription_start_date column
      if (!columns.subscription_start_date) {
        await queryInterface.addColumn(USERS_TABLE, 'subscription_start_date', {
          type: Sequelize.DATEONLY,
          allowNull: true,
          comment: 'Subscription start date for the user',
        });
        console.log("✅ Added 'subscription_start_date' column");
      }

      // Add subscription_end_date column
      if (!columns.subscription_end_date) {
        await queryInterface.addColumn(USERS_TABLE, 'subscription_end_date', {
          type: Sequelize.DATEONLY,
          allowNull: true,
          comment: 'Subscription end date for the user',
        });
        console.log("✅ Added 'subscription_end_date' column");
      }

      // Add index on subscription_end_date for efficient expiry queries
      try {
        await queryInterface.addIndex(USERS_TABLE, ['subscription_end_date'], {
          name: 'users_subscription_end_date_idx',
        });
        console.log("✅ Added index on 'subscription_end_date'");
      } catch (indexError) {
        // Index might already exist, ignore error
        console.log("ℹ️  Index on 'subscription_end_date' may already exist");
      }

      console.log("✅ Migration completed: Added subscription date columns to users table");
    } catch (error) {
      console.error("❌ Error adding subscription date columns:", error.message);
      throw error;
    }
  },

  down: async (queryInterface) => {
    const tableDescription = await queryInterface.describeTable(USERS_TABLE).catch(() => null);

    if (!tableDescription) {
      console.log("ℹ️  Table 'users' does not exist, skipping rollback");
      return;
    }

    try {
      const columns = await queryInterface.describeTable(USERS_TABLE);

      // Remove index first
      if (columns.subscription_end_date) {
        try {
          await queryInterface.removeIndex(USERS_TABLE, 'users_subscription_end_date_idx');
          console.log("✅ Removed index on 'subscription_end_date'");
        } catch (indexError) {
          console.log("ℹ️  Index may not exist, continuing...");
        }
      }

      // Remove subscription_end_date column
      if (columns.subscription_end_date) {
        await queryInterface.removeColumn(USERS_TABLE, 'subscription_end_date');
        console.log("✅ Removed 'subscription_end_date' column");
      }

      // Remove subscription_start_date column
      if (columns.subscription_start_date) {
        await queryInterface.removeColumn(USERS_TABLE, 'subscription_start_date');
        console.log("✅ Removed 'subscription_start_date' column");
      }

      console.log("✅ Rollback completed: Removed subscription date columns from users table");
    } catch (error) {
      console.error("❌ Error removing subscription date columns:", error.message);
      throw error;
    }
  },
};
