import { sequelize } from './config.js';
import { defineUser, defineSession, defineUploadToPostgres, defineUserRole, defineRecentSearch, defineLogUserActivity, defineLogDataActivity } from 'common-library';

const User = defineUser(sequelize);
const Session = defineSession(sequelize);
const Upload = defineUploadToPostgres(sequelize);
const UserRole = defineUserRole(sequelize);
const RecentSearch = defineRecentSearch(sequelize);
const LogUserActivity = defineLogUserActivity(sequelize);
const LogDataActivity = defineLogDataActivity(sequelize);

User.belongsTo(UserRole, { foreignKey: 'userRoleId', as: 'userRole' });
UserRole.hasMany(User, { foreignKey: 'userRoleId', as: 'users' });
User.belongsTo(User, { foreignKey: 'createdByUserId', as: 'createdBy' });
User.hasMany(User, { foreignKey: 'createdByUserId', as: 'createdUsers' });
Upload.belongsTo(User, { foreignKey: 'user_id', as: 'uploadedBy' });
RecentSearch.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
LogUserActivity.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
LogUserActivity.belongsTo(User, { foreignKey: 'performed_by_user_id', as: 'performedBy' });
LogDataActivity.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

export { sequelize, User, Session, Upload, UserRole, RecentSearch, LogUserActivity, LogDataActivity };
