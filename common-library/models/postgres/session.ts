import type { Sequelize, ModelStatic } from 'sequelize';
import { Model, DataTypes } from 'sequelize';

const defineSession = (sequelize: Sequelize): ModelStatic<Model> => {
  class Session extends Model {
    static associate(_models: Record<string, any>) {}
  }

  Session.init(
    {
      sid: { type: DataTypes.STRING, primaryKey: true },
      sess: { type: DataTypes.JSON, allowNull: false },
      expire: { type: DataTypes.DATE(6), allowNull: false },
    },
    {
      sequelize,
      modelName: 'Session',
      tableName: 'sessions',
      timestamps: false,
      indexes: [{ fields: ['expire'] }],
    }
  );

  return Session as unknown as ModelStatic<Model>;
};

export default defineSession;
