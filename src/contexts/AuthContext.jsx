import { createContext, useContext, useMemo, useState } from 'react';
import { loginUser, registerUser } from '../api/users';

const AuthContext = createContext();

const STORAGE_KEY = 'azura-auth-user';

function getInitialUser() {
  if (typeof window === 'undefined') {
    return null;
  }

  const storedUser = window.localStorage.getItem(STORAGE_KEY);
  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(storedUser);
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

function normalizeUser(userData) {
  const avatar =
    userData.avatar !== undefined
      ? userData.avatar
      : userData.name
        ? userData.name.trim().charAt(0).toUpperCase()
        : '?';

  return { ...userData, avatar };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getInitialUser);

  const login = async (userData) => {
    const authenticatedUser = await loginUser(userData);
    const nextUser = normalizeUser(authenticatedUser);
    setUser(nextUser);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
  };

  const register = async (userData) => {
    const registeredUser = await registerUser(userData);
    const nextUser = normalizeUser(registeredUser);
    setUser(nextUser);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
  };

  const updateSessionUser = (userData) => {
    const nextUser = normalizeUser(userData);
    setUser(nextUser);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
  };

  const logout = () => {
    setUser(null);
    window.localStorage.removeItem(STORAGE_KEY);
  };

  const value = useMemo(() => ({ user, login, register, logout, updateSessionUser }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
