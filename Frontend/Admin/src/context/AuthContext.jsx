import React, { createContext, useContext, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { disconnectSocket } from '../api/socketClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('lumina_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(false);

  const persist = (data) => {
    localStorage.setItem('lumina_token', data.token);
    localStorage.setItem('lumina_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await axiosClient.post('/auth/login', { email, password });
      if (data.requires2FA) {
        return { requires2FA: true, tempToken: data.tempToken, user: data.user };
      }
      return persist(data);
    } finally {
      setLoading(false);
    }
  };

  const verifyTwoFactorLogin = async (tempToken, code) => {
    setLoading(true);
    try {
      const { data } = await axiosClient.post('/auth/2fa/login', { tempToken, code });
      return persist(data);
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const { data } = await axiosClient.post('/auth/register', payload);
      return persist(data);
    } finally {
      setLoading(false);
    }
  };

  const updateUserAvatar = (avatarUrl) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        avatarUrl,
        gamification: prev.gamification ? { ...prev.gamification, avatarUrl } : prev.gamification
      };
      localStorage.setItem('lumina_user', JSON.stringify(updated));
      return updated;
    });
  };

  const updateTwoFactorStatus = (twoFactorEnabled) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, twoFactorEnabled };
      localStorage.setItem('lumina_user', JSON.stringify(updated));
      return updated;
    });
  };

  const logout = () => {
    disconnectSocket();
    localStorage.removeItem('lumina_token');
    localStorage.removeItem('lumina_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        verifyTwoFactorLogin,
        register,
        logout,
        updateUserAvatar,
        updateTwoFactorStatus,
        loading
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
