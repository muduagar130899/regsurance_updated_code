import type { Sequelize } from 'sequelize';
import { DataTypes } from 'sequelize';

export default (sequelize: Sequelize) => {
  const LogDataActivity = sequelize.define(
    'LogDataActivity',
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
        comment: 'User who performed the data activity'
      },
      user_activity_type: {
        type: DataTypes.ENUM('UPLOAD', 'UPDATE', 'DOWNLOAD'),
        allowNull: false,
        comment: 'Type of data activity performed'
      },
    },
    {
      tableName: 'log_data_activities',
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      indexes: [
        { fields: ['user_id'] },
        { fields: ['user_activity_type'] },
        { fields: ['created_at'] },
        { fields: ['user_id', 'created_at'] }
      ],
    }
  );

  (LogDataActivity as any).associate = (models: any) => {
    (LogDataActivity as any).belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return LogDataActivity;
};
