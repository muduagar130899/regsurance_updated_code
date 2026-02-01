import type { Sequelize, ModelStatic } from 'sequelize';
import { Model, DataTypes } from 'sequelize';

const defineUser = (sequelize: Sequelize): ModelStatic<Model> => {
  class User extends Model {
    static associate(models: Record<string, any>) {
      // Define associations here if needed
    }
  }

  User.init(
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      userRoleId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'user_role_id',
      },
      createdByUserId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'created_by_user_id',
      },
      name: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
      email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
      status: { type: DataTypes.SMALLINT, allowNull: false, defaultValue: 1 },
      googleId: { type: DataTypes.STRING, unique: true, allowNull: true },
      firstName: { type: DataTypes.STRING, allowNull: true },
      lastName: { type: DataTypes.STRING, allowNull: true },
      otp: { type: DataTypes.STRING, allowNull: true },
      otpExpiry: { type: DataTypes.DATE, allowNull: true },
      displayName: { type: DataTypes.STRING, allowNull: true },
      image: { type: DataTypes.STRING, allowNull: true },
      subscriptionStartDate: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        field: 'subscription_start_date',
        comment: 'Subscription start date for the user',
      },
      subscriptionEndDate: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        field: 'subscription_end_date',
        comment: 'Subscription end date for the user',
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'users',
      timestamps: true,
    }
  );

  return User as unknown as ModelStatic<Model>;
};

export default defineUser;
