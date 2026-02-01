import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as LocalStrategy } from "passport-local";
import { Op } from "sequelize";
import { defineUser, defineUserRole } from '../../models';
import sequelize from '../postgres/connection';
import { GLOBAL_ENV } from '../env';

// Initialize User model
const User = defineUser(sequelize) as any;
const UserRole = defineUserRole(sequelize) as any;

User.belongsTo(UserRole, { foreignKey: "userRoleId", as: "userRole" });
UserRole.hasMany(User, { foreignKey: "userRoleId", as: "users" });

const isSuperAdminModeEnabled =
  process.env.SUPERADMIN_MODE === "true" || process.env.SUPERADMIN_MODE === "1";

const attachRoleMetadata = (user: any) => {
  if (!user) {
    return user;
  }
  const roleName =
    user.userRole?.role != null
      ? String(user.userRole.role).toLowerCase()
      : Array.isArray(user.roles) && user.roles.length > 0
      ? String(user.roles[0]).toLowerCase()
      : null;

  const normalizedRoles =
    roleName != null
      ? [roleName]
      : Array.isArray(user.roles)
      ? user.roles.map((role: any) => String(role).toLowerCase())
      : [];

  const uniqueRoles = Array.from(new Set(normalizedRoles));

  if (isSuperAdminModeEnabled) {
    if (!uniqueRoles.includes("superadmin")) {
      uniqueRoles.unshift("superadmin");
    }
    user.setDataValue?.("role", "superadmin");
  } else if (roleName != null) {
    user.setDataValue?.("role", roleName);
  }

  user.setDataValue?.("roles", uniqueRoles);
  return user;
};

export default function configurePassport(passport: any): void {
  passport.use(
    new LocalStrategy(
      {
        usernameField: "email",
        passwordField: "otp",
      },
      async (email: string, otp: string, done: any) => {
        try {
          const user = await User.findOne({
            where: { email },
            include: [
              {
                model: UserRole,
                as: "userRole",
                attributes: ["id", "role"],
              },
            ],
          });
          if (!user) return done(null, false, { message: "User not found" });
          if (user.otp !== otp || new Date() > user.otpExpiry)
            return done(null, false, { message: "Invalid or expired OTP" });
          await user.update({ otp: null, otpExpiry: null, status: 1 });
          attachRoleMetadata(user);
          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );
  
  // Only register GoogleStrategy if credentials are provided
  if (GLOBAL_ENV.GOOGLE.CLIENT_ID && GLOBAL_ENV.GOOGLE.CLIENT_SECRET && GLOBAL_ENV.GOOGLE.CALLBACK_URL) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: GLOBAL_ENV.GOOGLE.CLIENT_ID,
          clientSecret: GLOBAL_ENV.GOOGLE.CLIENT_SECRET,
          callbackURL:
            GLOBAL_ENV.GOOGLE.CALLBACK_URL,
        },
        async (accessToken: string, refreshToken: string, profile: any, done: any) => {
          try {
            let user = await User.findOne({
              where: {
                [Op.or]: [
                  { googleId: profile.id },
                  { email: profile.emails[0].value },
                ],
              },
              include: [
                {
                  model: UserRole,
                  as: "userRole",
                  attributes: ["id", "role"],
                },
              ],
            });
            if (user) {
              attachRoleMetadata(user);
              done(null, user);
            } else {
              const defaultRole =
                (await UserRole.findOne({
                  where: { role: "SUPERADMIN" },
                })) ?? null;
              user = await User.create({
                name: profile.displayName,
                email: profile.emails[0].value,
                googleId: profile.id,
                displayName: profile.displayName,
                firstName: profile.name.givenName,
                lastName: profile.name.familyName,
                image: profile.photos[0].value,
                status: 1,
                userRoleId: defaultRole?.id ?? null,
              });
              if (defaultRole) {
                user.setDataValue("userRole", defaultRole);
              }
              attachRoleMetadata(user);
              done(null, user);
            }
          } catch (err) {
            console.error(err);
            done(err, null);
          }
        }
      )
    );
  } else {
    console.warn('⚠️  Google OAuth credentials not configured. GoogleStrategy will not be available.');
    console.warn(`   CLIENT_ID: ${GLOBAL_ENV.GOOGLE.CLIENT_ID ? 'set' : 'missing'}`);
    console.warn(`   CLIENT_SECRET: ${GLOBAL_ENV.GOOGLE.CLIENT_SECRET ? 'set' : 'missing'}`);
    console.warn(`   CALLBACK_URL: ${GLOBAL_ENV.GOOGLE.CALLBACK_URL ? 'set' : 'missing'}`);
  }

  passport.serializeUser((user: any, done: any) => {
    done(null, user.id);
  });
  passport.deserializeUser(async (id: number, done: any) => {
    try {
      // Include subscription dates in deserialized user to avoid additional queries in middleware
      const user = await User.findByPk(id, {
        attributes: ['id', 'email', 'name', 'status', 'userRoleId', 'subscriptionStartDate', 'subscriptionEndDate'],
        include: [
          {
            model: UserRole,
            as: "userRole",
            attributes: ["id", "role"],
          },
        ],
      });
      attachRoleMetadata(user);
      done(null, user);
    } catch (err) {
      done(err, null);
    }
  });
}
