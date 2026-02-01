import { GLOBAL_ENV } from "../env";
import { Sequelize } from "sequelize";
import { getSequelizeOptions } from "./config";

const sequelize = new Sequelize(
  GLOBAL_ENV.POSTGRE.NAME,
  GLOBAL_ENV.POSTGRE.USER,
  GLOBAL_ENV.POSTGRE.PASSWORD,
  getSequelizeOptions() as any
);

// const sequelize = new Sequelize(
//   GLOBAL_ENV.POSTGRE.NAME,
//   GLOBAL_ENV.POSTGRE.USER,
//   GLOBAL_ENV.POSTGRE.PASSWORD,
//   {
//     ...getSequelizeOptions(),
//     define: {
//       freezeTableName: true, // 🔥 THIS IS THE FIX
//       underscored: true,
//     },
//   } as any
// );




export default sequelize;

export const testConnection = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    console.log("✅ PostgreSQL connection has been established successfully.");
  } catch (error) {
    console.error("❌ Unable to connect to PostgreSQL database:", error);
  }
};
