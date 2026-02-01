import type { Sequelize, ModelStatic } from 'sequelize';
import { Model, DataTypes } from 'sequelize';

const defineUserRole = (sequelize: Sequelize): ModelStatic<Model> => {
  class UserRole extends Model {
    static associate(models: Record<string, any>) {
      // Define associations here if needed
    }
  }

  UserRole.init(
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      role: {
        type: DataTypes.STRING(10),
        allowNull: false,
        unique: true,
        validate: {
          notEmpty: true,
          len: [1, 10],
        },
      },
      description: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [1, 200],
        },
      },
    },
    {
      sequelize,
      modelName: 'UserRole',
      tableName: 'user_roles',
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  return UserRole as unknown as ModelStatic<Model>;
};

export default defineUserRole;
