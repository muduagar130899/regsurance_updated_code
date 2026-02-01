import type { Sequelize } from 'sequelize';
import { DataTypes } from 'sequelize';

export default (sequelize: Sequelize) => {
  const LogUserActivity = sequelize.define(
    'LogUserActivity',
    {
      id: { 
        type: DataTypes.BIGINT, 
        primaryKey: true, 
        autoIncrement: true, 
        allowNull: false 
      },
      user_id: { 
        type: DataTypes.BIGINT, 
        allowNull: false, 
        references: { model: 'users', key: 'id' },
        comment: 'User who is the subject of the activity'
      },
      user_activity_type: {
        type: DataTypes.ENUM('CREATE', 'DELETE', 'ACTIVATE', 'DEACTIVATE', 'UPDATE', 'LOGIN', 'LOGOUT'),
        allowNull: false,
        comment: 'Type of user activity performed'
      },
      performed_by_user_id: {
        type: DataTypes.BIGINT,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        comment: 'User who performed the activity (for ACTIVATE, DEACTIVATE, DELETE actions)'
      },
    },
    {
      tableName: 'log_user_activities',
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      indexes: [
        { fields: ['user_id'] },
        { fields: ['user_activity_type'] },
        { fields: ['performed_by_user_id'] },
        { fields: ['created_at'] },
        { fields: ['user_id', 'created_at'] }
      ],
    }
  );

  (LogUserActivity as any).associate = (models: any) => {
    (LogUserActivity as any).belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    (LogUserActivity as any).belongsTo(models.User, { foreignKey: 'performed_by_user_id', as: 'performedBy' });
  };

  return LogUserActivity;
};
