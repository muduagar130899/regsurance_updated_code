import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

interface UserState {
  id: number | null;
  name: string | null;
  role: string | null;
  subscriptionStartDate: string | null;
  subscriptionEndDate: string | null;
  isAuthenticated: boolean;
}

const initialState: UserState = {
  id: null,
  name: null,
  role: null,
  subscriptionStartDate: null,
  subscriptionEndDate: null,
  isAuthenticated: false,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser: (
      state,
      action: PayloadAction<Omit<UserState | null, "isAuthenticated">>
    ) => {
      if (!action.payload) {
        return;
      }

      const payload = action.payload as Partial<UserState> & {
        Name?: string | null;
        Email?: string | null;
        Status?: string | null;
      };

      const normalized = {
        id: payload.id ?? state.id ?? null,
        name: payload.name ?? payload.Name ?? state.name ?? null,
        role: payload.role ?? state.role ?? null,
        subscriptionStartDate: payload.subscriptionStartDate ?? state.subscriptionStartDate ?? null,
        subscriptionEndDate: payload.subscriptionEndDate ?? state.subscriptionEndDate ?? null,
        isAuthenticated: true,
      };

      Object.assign(state, normalized);
    },
    clearUser: (state) => {
      Object.assign(state, initialState);
    },
  },
});

export const { setUser, clearUser } = userSlice.actions;
export default userSlice.reducer;
