export const USER_ROLES = {
  SUPERADMIN: "SUPERADMIN",
  SUPPLIER: "SUPPLIER",
  END_USER: "VIEWER",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const USER_ROLE_VALUES: UserRole[] = Object.values(USER_ROLES);

const ALIAS_MAP: Record<string, UserRole> = {
  superadmin: USER_ROLES.SUPERADMIN,
  supplier: USER_ROLES.SUPPLIER,
  "end-user": USER_ROLES.END_USER,
  viewer: USER_ROLES.END_USER,
};

export const normalizeUserRole = (value: unknown): UserRole | null => {
  if (typeof value !== "string") {
    return null;
  }

  const key = value.trim().toLowerCase();

  return ALIAS_MAP[key] ?? null;
};

export const isUserRole = (value: unknown): value is UserRole => {
  if (typeof value !== "string") {
    return false;
  }

  return USER_ROLE_VALUES.includes(value.toUpperCase() as UserRole);
};
