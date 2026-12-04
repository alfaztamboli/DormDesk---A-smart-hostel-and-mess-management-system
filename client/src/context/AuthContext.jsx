import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "../api.js";

const AuthContext = createContext(null);

export const dashboardPath = (role) =>
  role === "hostel_admin" ? "/admin/hostel" : role === "mess_admin" ? "/admin/mess" : "/student";

export const roleLabel = (role) =>
  role === "hostel_admin" ? "Hostel Admin" : role === "mess_admin" ? "Mess Admin" : "Student";

function readSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("dormdesk_user"));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser());
  const [checking, setChecking] = useState(!!localStorage.getItem("dormdesk_token"));

  const saveUser = useCallback((u) => {
    setUser(u);
    localStorage.setItem("dormdesk_user", JSON.stringify(u));
  }, []);

  // Called after a successful login/signup.
  const login = useCallback(
    ({ token, user: u }) => {
      localStorage.setItem("dormdesk_token", token);
      saveUser(u);
    },
    [saveUser]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("dormdesk_token");
    localStorage.removeItem("dormdesk_user");
    setUser(null);
  }, []);

  // On first load, ask the server "is my saved token still valid?"
  useEffect(() => {
    if (!localStorage.getItem("dormdesk_token")) return;
    api("/auth/me")
      .then((d) => saveUser(d.user))
      .catch((e) => {
        if (e.status === 401) logout(); // expired or deleted account
      })
      .finally(() => setChecking(false));
  }, [saveUser, logout]);

  return (
    <AuthContext.Provider value={{ user, checking, login, logout, updateUser: saveUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
