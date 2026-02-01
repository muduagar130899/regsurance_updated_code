import connectMongoDB from './mongo/connection';
import sequelize from './postgres/connection';

let initialized = false;
let initializing: Promise<void> | null = null;

export const initializeDBConnections = async (): Promise<void> => {
  if (initialized) return;

  if (!initializing) {
    initializing = (async () => {
      await connectMongoDB();
      await sequelize.authenticate();

      initialized = true;
    })();
  }

  return initializing;
};
