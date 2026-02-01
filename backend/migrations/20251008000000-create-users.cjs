'use strict';

const USERS_TABLE = 'users';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const tableDescription = await queryInterface.describeTable(USERS_TABLE).catch(() => null);

    if (tableDescription) {
      console.log("ℹ️  Table 'users' already exists, skipping creation");
      return;
    }

    try {
      await queryInterface.createTable(USERS_TABLE, {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true,
          allowNull: false,
        },
        user_role_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
        },
        created_by_user_id: {
          type: Sequelize.INTEGER,
          allowNull: true,
        },
        name: {
          type: Sequelize.STRING,
          allowNull: false,
        },
        email: {
          type: Sequelize.STRING,
          allowNull: false,
          unique: true,
        },
        status: {
          type: Sequelize.SMALLINT,
          allowNull: false,
          defaultValue: 1,
          comment: '1 = active, 0 = inactive',
        },
        googleId: {
          type: Sequelize.STRING,
          allowNull: true,
          unique: true,
        },
        firstName: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        lastName: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        otp: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        otpExpiry: {
          type: Sequelize.DATE,
          allowNull: true,
        },
        displayName: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        image: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        createdAt: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
        updatedAt: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
      });

      await queryInterface.addIndex(USERS_TABLE, ['email'], {
        name: 'users_email_unique',
        unique: true,
      });

      await queryInterface.addIndex(USERS_TABLE, ['user_role_id'], {
        name: 'users_user_role_id_idx',
      }).catch(() => {});

      await queryInterface.addIndex(USERS_TABLE, ['status'], {
        name: 'users_status_idx',
      }).catch(() => {});

      await queryInterface.addIndex(USERS_TABLE, ['created_by_user_id'], {
        name: 'users_created_by_user_id_idx',
      }).catch(() => {});

      console.log("✅ Created 'users' table with indexes");
    } catch (error) {
      console.error("❌ Error creating 'users' table:", error.message);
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
      await queryInterface.dropTable(USERS_TABLE);
      console.log("✅ Dropped 'users' table");
    } catch (error) {
      console.error("❌ Error dropping 'users' table:", error.message);
      throw error;
    }
  },
};
