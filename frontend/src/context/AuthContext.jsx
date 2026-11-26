import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('pitwall_token'));
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState({ drivers: [], constructors: [] });

  const clearSession = useCallback(() => {
    localStorage.removeItem('pitwall_token');
    setToken(null);
    setUser(null);
    setStats(null);
    setFavorites({ drivers: [], constructors: [] });
  }, []);

  const syncFavorites = (favRes) => {
    setFavorites({
      drivers: (favRes.drivers || []).map((d) => d.driverId),
      constructors: favRes.constructors || []
    });
  };

  const loadUserData = useCallback(async () => {
    try {
      const [profileRes, favRes] = await Promise.all([api.getProfile(), api.getFavorites()]);
      setUser(profileRes.user);
      setStats(profileRes.stats);
      syncFavorites(favRes);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    // Intenta recuperar sesion desde cookie HttpOnly o token guardado.
    loadUserData();
  }, [token, loadUserData]);

  const login = async (email, password) => {
    const data = await api.login(email, password);
    localStorage.setItem('pitwall_token', data.token);
    setToken(data.token);
    setUser(data.user);
    const [profileRes, favRes] = await Promise.all([api.getProfile(), api.getFavorites()]);
    setStats(profileRes.stats);
    syncFavorites(favRes);
    return data;
  };

  const register = async (nombre, email, password) => {
    const data = await api.register(nombre, email, password);
    localStorage.setItem('pitwall_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setFavorites({ drivers: [], constructors: [] });
    return data;
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // Limpieza local garantizada aunque falle la red.
    }
    clearSession();
  };

  const updateProfile = async (payload) => {
    const res = await api.updateProfile(payload);
    setUser(res.user);
    return res.user;
  };

  const changePassword = async (payload) => api.changePassword(payload);

  const toggleDriverFavorite = async (driverId) => {
    if (!user) return false;
    const res = await api.toggleFavoriteDriver(driverId);
    syncFavorites(res);
    return true;
  };

  const reorderFavoriteDrivers = async (driverIds) => {
    if (!user) return false;
    const res = await api.reorderFavoriteDrivers(driverIds);
    syncFavorites(res);
    return true;
  };

  const toggleConstructorFavorite = async (constructorId) => {
    if (!user) return false;
    const res = await api.toggleFavoriteConstructor(constructorId);
    syncFavorites(res);
    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        stats,
        token,
        loading,
        isAdmin: user?.rol === 'ADMIN',
        favorites,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        toggleDriverFavorite,
        reorderFavoriteDrivers,
        toggleConstructorFavorite,
        refreshUser: loadUserData
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  return ctx;
}
