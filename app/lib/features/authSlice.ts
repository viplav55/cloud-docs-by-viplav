import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type UserRole = "owner" | "editor" | "viewer";

export interface User {
  email: string;
  name: string;
  role: UserRole;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

const IS_SERVER = typeof window === "undefined";

const getSavedUser = (): User | null => {
  if (IS_SERVER) return null;
  const saved = localStorage.getItem("drive_auth_user");
  return saved ? JSON.parse(saved) : null;
};

const initialState: AuthState = {
  user: getSavedUser(),
  isAuthenticated: !!getSavedUser(),
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      if (!IS_SERVER)
        localStorage.setItem("drive_auth_user", JSON.stringify(action.payload));
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      if (!IS_SERVER) localStorage.removeItem("drive_auth_user");
    },
    setRole: (state, action: PayloadAction<UserRole>) => {
      if (state.user) {
        state.user.role = action.payload;
        if (!IS_SERVER)
          localStorage.setItem("drive_auth_user", JSON.stringify(state.user));
      }
    },
  },
});

export const { login, logout, setRole } = authSlice.actions;
export default authSlice.reducer;
