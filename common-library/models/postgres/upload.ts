import type { Sequelize } from 'sequelize';
import { DataTypes } from 'sequelize';

export default (sequelize: Sequelize) => {
  const Upload = sequelize.define(
    'Upload',
    {
      id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true, allowNull: false },
      // Must match the actual User table name (see models/postgres/user.ts -> tableName: 'users')
      user_id: { type: DataTypes.BIGINT, allowNull: false, references: { model: 'users', key: 'id' } },
      key_name: { type: DataTypes.STRING, allowNull: false, comment: 'S3 object key for the uploaded file' },
      processing_status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'PROCESSING',
        comment: 'Status of file processing (PROCESSING, FAILED, COMPLETED)',
      },
      s3_meta: { type: DataTypes.JSON, allowNull: false, comment: 'S3 metadata' },
    },
    {
      tableName: 'uploads',
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      indexes: [{ fields: ['user_id'] }, { fields: ['processing_status'] }, { fields: ['created_at'] }],
    }
  );

  (Upload as any).associate = (models: any) => {
    (Upload as any).belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return Upload;
};
