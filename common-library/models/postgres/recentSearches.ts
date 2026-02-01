import type { Sequelize } from 'sequelize';
import { DataTypes } from 'sequelize';

export default (sequelize: Sequelize) => {
  const RecentSearch = sequelize.define(
    'RecentSearch',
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
        comment: 'User who performed the search'
      },
      search_type: {
        type: DataTypes.ENUM('SINGLE', 'MULTIPLE'),
        allowNull: false,
        comment: 'Type of search: SINGLE for single SKU, MULTIPLE for multiple SKUs'
      },
      search_string: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: 'The search string (SKU or comma-separated SKUs)'
      },
    },
    {
      tableName: 'recent_searches',
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      indexes: [
        { fields: ['user_id'] },
        { fields: ['created_at'] },
        { fields: ['user_id', 'created_at'] }
      ],
    }
  );

  (RecentSearch as any).associate = (models: any) => {
    (RecentSearch as any).belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return RecentSearch;
};

