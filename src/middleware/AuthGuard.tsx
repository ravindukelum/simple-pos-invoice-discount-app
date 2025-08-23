import React, { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import { supabase } from '../supabase';
import { CentralizedDatabaseService, UserProfile } from '../services/CentralizedDatabaseService';
import { User } from '@supabase/supabase-js';
import Login from '../Login';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  dbService: CentralizedDatabaseService | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  isAdmin: () => boolean;
  isCashier: () => boolean;
  canAccessModule: (module: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [dbService, setDbService] = useState<CentralizedDatabaseService | null>(null);
  const [loading, setLoading] = useState(true);
  const isHandlingSessionRef = useRef(false);
  const lastHandledUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Single source of truth for session changes, including the initial session
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session?.user?.id);

      // Handle the initial session explicitly to avoid racing with a manual getSession()
      if (event === 'INITIAL_SESSION') {
        if (session?.user) {
          if (lastHandledUserIdRef.current === session.user.id || isHandlingSessionRef.current) {
            console.log('AuthGuard: initial session already handled or in progress');
            setLoading(false);
            return;
          }
          await handleUserSession(session.user);
        } else {
          // No session at start
          setUser(null);
          setUserProfile(null);
          setDbService(null);
          setLoading(false);
        }
        return;
      }

      if (event === 'SIGNED_IN' && session?.user) {
        if (lastHandledUserIdRef.current === session.user.id) {
          console.log('AuthGuard: duplicate SIGNED_IN for same user, ignoring');
          return;
        }
        if (isHandlingSessionRef.current) {
          console.log('AuthGuard: handleUserSession already running, skipping');
          return;
        }
        await handleUserSession(session.user);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setUserProfile(null);
        setDbService(null);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleUserSession = async (authUser: User) => {
    if (isHandlingSessionRef.current) {
      console.log('AuthGuard: handleUserSession re-entry prevented');
      return;
    }
    isHandlingSessionRef.current = true;
    setLoading(true);
    try {
      setUser(authUser);

      // Initialize database service
      const service = new CentralizedDatabaseService(authUser.id);
      
      // Get user profile, create if it doesn't exist
      let profile = await service.getUserProfile();
      if (!profile) {
        console.log('User profile not found, creating one...');
        profile = await service.createUserProfileIfNotExists(authUser);
        if (!profile) {
          console.error('Failed to create user profile');
          return;
        }
      }

      // Set minimal state BEFORE heavy initialization to avoid blocking the UI
      setUserProfile(profile);
      setDbService(service);

      // If user is suspended, sign out and stop here
      if (profile.status === 'suspended') {
        console.warn('User account is suspended');
        await signOut();
        return;
      }

      console.log('Starting background initialization for user:', authUser.id);

      // Kick off initialization in the background (non-blocking)
      Promise.resolve()
        .then(async () => {
          const initialized = await service.initialize();
          if (!initialized) {
            console.error('Failed to initialize database service - continuing with limited functionality');
            return;
          }

          // Update last login after successful init
          await service.updateLastLogin();

          console.log('User session initialized:', {
            userId: authUser.id,
            email: authUser.email,
            role: profile.role,
            status: profile.status
          });
        })
        .catch((error) => {
          console.error('Background initialization error:', error);
        });
    } catch (error) {
      console.error('Error handling user session:', error);
    } finally {
      // Ensure loading is cleared in all cases to prevent stuck spinners
      lastHandledUserIdRef.current = authUser.id;
      isHandlingSessionRef.current = false;
      setLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<User> => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.user) throw new Error('Login failed - no user returned');
    return data.user;
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error signing out:', error);
      }
    } catch (error) {
      console.error('Error in signOut:', error);
    }
  };

  const hasPermission = (permission: string): boolean => {
    return dbService?.hasPermission(permission) || false;
  };

  const isAdmin = (): boolean => {
    return dbService?.isAdmin() || false;
  };

  const isCashier = (): boolean => {
    return dbService?.isCashier() || false;
  };

  const canAccessModule = (module: string): boolean => {
    if (!dbService || !userProfile) return false;

    // Admin can access everything
    if (isAdmin()) return true;

    // Cashier restrictions - only sales and invoice access
    if (isCashier()) {
      const allowedModules = ['sales', 'invoice'];
      return allowedModules.includes(module.toLowerCase());
    }

    // Manager and viewer permissions based on module
    switch (module.toLowerCase()) {
      case 'sales':
        return hasPermission('sales_read');
      case 'invoice':
        return hasPermission('sales_read');
      case 'inventory':
        return hasPermission('inventory_read');
      case 'partners':
        return hasPermission('partners_read');
      case 'investments':
        return hasPermission('investments_read');
      case 'settings':
        return hasPermission('settings_read');
      case 'users':
        return hasPermission('users_read');
      case 'reports':
        return hasPermission('reports_read');
      default:
        return false;
    }
  };

  const value: AuthContextType = {
    user,
    userProfile,
    dbService,
    loading,
    login,
    signOut,
    hasPermission,
    isAdmin,
    isCashier,
    canAccessModule
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Higher-order component for protecting routes
interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermission?: string;
  requiredModule?: string;
  adminOnly?: boolean;
  fallback?: ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredPermission,
  requiredModule,
  adminOnly = false,
  fallback = <div className="p-4 text-center text-red-600">Access Denied</div>
}) => {
  const { user, userProfile, loading, hasPermission, isAdmin, canAccessModule } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user || !userProfile) {
    return <Login onLogin={() => {}} />;
  }

  if (userProfile.status !== 'active') {
    return (
      <div className="p-4 text-center">
        <h2 className="text-xl font-semibold mb-2 text-red-600">Account Inactive</h2>
        <p className="text-gray-600">Your account is currently {userProfile.status}. Please contact an administrator.</p>
      </div>
    );
  }

  if (adminOnly && !isAdmin()) {
    return fallback;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return fallback;
  }

  if (requiredModule && !canAccessModule(requiredModule)) {
    return fallback;
  }

  return <>{children}</>;
};

// Hook for checking permissions in components
export const usePermissions = () => {
  const { hasPermission, isAdmin, isCashier, canAccessModule } = useAuth();
  
  return {
    hasPermission,
    isAdmin,
    isCashier,
    canAccessModule,
    canWrite: (module: string) => {
      if (isAdmin()) return true;
      return hasPermission(`${module}_write`);
    },
    canRead: (module: string) => {
      if (isAdmin()) return true;
      return hasPermission(`${module}_read`);
    },
    canDelete: (module: string) => {
      if (isAdmin()) return true;
      return hasPermission(`${module}_delete`);
    }
  };
};