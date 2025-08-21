import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { User } from '@supabase/supabase-js';
import { SessionManager } from './utils/sessionManager';

type AuthContextType = {
  currentUser: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session?.user?.email);
      
      if (event === 'SIGNED_IN') {
        setCurrentUser(session?.user || null);
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        // Clear any cached data on logout
        localStorage.clear();
      } else if (event === 'TOKEN_REFRESHED') {
        setCurrentUser(session?.user || null);
      }
      
      setLoading(false);
    });

    // Initial check for current user using SessionManager
    const initializeAuth = async () => {
      try {
        const { user, isValid } = await SessionManager.initializeSession();
        setCurrentUser(isValid ? user : null);
      } catch (error) {
        console.error('Error initializing auth:', error);
        setCurrentUser(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
    
    // Set up periodic session validation
    const sessionCheckInterval = setInterval(async () => {
      if (currentUser) {
        const isValid = await SessionManager.validateAndRefreshSession();
        if (!isValid) {
          console.log('Session expired, logging out');
          setCurrentUser(null);
          SessionManager.clearSessionFromStorage();
        }
      }
    }, 5 * 60 * 1000); // Check every 5 minutes

    return () => {
      authListener.subscription.unsubscribe();
      clearInterval(sessionCheckInterval);
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.user) throw new Error('Login failed - no user returned');
    return data.user;
  };

  const register = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    if (!data.user) throw new Error('Registration failed - no user returned');
    return data.user;
  };

  const logout = async () => {
    try {
      await SessionManager.logout();
      setCurrentUser(null);
      console.log('User logged out successfully');
    } catch (error) {
      console.error('Error during logout:', error);
      // Even if logout fails, clear local state
      setCurrentUser(null);
      SessionManager.clearSessionFromStorage();
      throw error;
    }
  };

  const value = {
    currentUser,
    loading,
    login,
    register,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};