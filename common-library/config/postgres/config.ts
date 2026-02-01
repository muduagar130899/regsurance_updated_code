import { GLOBAL_ENV } from '../env';

const parsePort = (value: string | undefined, fallback: number): number => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

// export const getSslOption = (host: string): any => {
//   if (['LOCAL', 'DEVELOPMENT'].includes(GLOBAL_ENV.ENV.NODE_ENV)) {
//     return {
//       rejectUnauthorized: false,
//       mode: "disable",
//       // require: true,
//     };
//   }

//   return false;
// };

export const getSslOption = (host: string): any => {
  if (['LOCAL', 'DEVELOPMENT'].includes(GLOBAL_ENV.ENV.NODE_ENV)) {
    return false; // ✅ COMPLETELY disable SSL locally
  }

  return {
    require: true,
    rejectUnauthorized: false,
  };
};


export const getSequelizeOptions = () => {
  const host = GLOBAL_ENV.POSTGRE.HOST;
  return {
    host,
    port: parsePort(GLOBAL_ENV.POSTGRE.PORT, 5432),
    dialect: GLOBAL_ENV.POSTGRE.DIALECT,
    dialectOptions: {
      ssl: getSslOption(host),
      connectTimeout: 15000,
      timezone: 'UTC',
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 60000,
      idle: 10000,
    },
    logging: false,
    define: {
      timestamps: true,
      timezone: '+00:00',
    },
  };
};

export const getPoolConfig = () => {
  const host = GLOBAL_ENV.POSTGRE.HOST;

  return {
    database: GLOBAL_ENV.POSTGRE.NAME,
    user: GLOBAL_ENV.POSTGRE.USER,
    password: GLOBAL_ENV.POSTGRE.PASSWORD,
    host,
    port: parsePort(GLOBAL_ENV.POSTGRE.PORT, 5432),
    ssl: getSslOption(host),
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
    keepAlive: true,
    application_name: 'regsurance-backend',
    statement_timeout: 15000,
    query_timeout: 15000,
  };
};

export default { getSslOption, getSequelizeOptions, getPoolConfig };
