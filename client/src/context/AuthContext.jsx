import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from 'react';

import {
  fetchMe,
  loginUser,
  registerUser,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [token, setToken] = useState(
    localStorage.getItem('aqi_vision_token') || null
  );

  const [loading, setLoading] = useState(true);

  // =========================
  // LOGOUT
  // =========================

  const logout = () => {
    localStorage.removeItem('aqi_vision_token');

    setToken(null);
    setUser(null);
  };

  // =========================
  // LOAD EXISTING SESSION
  // =========================

  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetchMe();

        setUser(response.user);
      } catch (error) {
        console.warn(
          '[AuthContext] Session invalid. Logging out.'
        );

        localStorage.removeItem('aqi_vision_token');

        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [token]);

  // =========================
  // LOGIN
  // =========================

  const login = async (email, password) => {
    const response = await loginUser({
      email,
      password,
    });

    localStorage.setItem(
      'aqi_vision_token',
      response.token
    );

    setToken(response.token);
    setUser(response.user);

    return response;
  };

  // =========================
  // REGISTER
  // =========================

  const register = async (
    name,
    email,
    password,
    preferredCity
  ) => {
    const response = await registerUser({
      name,
      email,
      password,
      preferredCity,
    });

    localStorage.setItem(
      'aqi_vision_token',
      response.token
    );

    setToken(response.token);
    setUser(response.user);

    return response;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// =========================
// CUSTOM HOOK
// =========================

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return context;
}