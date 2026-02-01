export interface RegsuranceUser {
  id: string;
  name: string;
  email: string;
  status: string;
  role?: string | null;
  createdAt?: string;
  updatedAt?: string;
  createdByUserId?: number | null;
  createdByEmail?: string | null;
  createdByName?: string | null;
}
