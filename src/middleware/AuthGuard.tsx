import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { supabase } from '../supabase';
import { CentralizedDatabaseService, UserProfile } from '../services/CentralizedDatabaseService';
import { User } from '@supabase/supabase-js';
import AuthScreen from '../AuthScreen';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  dbService: CentralizedDatabaseService | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (email: string, password: string, fullName: string) => Promise<User>;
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

  const signOut = useCallback(async () => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error signing out:', error);
      }
    } else {
      console.log('No active session to sign out');
    }
  } catch (error) {
    console.error('Error in signOut:', error);
  }
}, []);

useEffect(() => {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    console.log('Auth state changed:', event, session?.user?.id);
    console.log('Current loading state:', loading);
    console.log('Is handling session:', isHandlingSessionRef.current);

    if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
      setUser(session?.user ?? null);
    } else if (event === 'SIGNED_OUT') {
      setUser(null);
    }
  });

  return () => {
    subscription.unsubscribe();
  };
}, []);

useEffect(() => {
  if (!user) {
    setUserProfile(null);
    setDbService(null);
    setLoading(false);
    lastHandledUserIdRef.current = null;
    return;
  }

  if (lastHandledUserIdRef.current === user.id || isHandlingSessionRef.current) {
    console.log('Duplicate initialization prevented for user:', user.id);
    return;
  }

  lastHandledUserIdRef.current = user.id;
  isHandlingSessionRef.current = true;
 
  const initUser = async () => {
     setLoading(true);
     try {
       console.log('Creating CentralizedDatabaseService instance');
       const service = new CentralizedDatabaseService();
       console.log('DB service instance created');
 
       console.log('Calling getUserProfile');
       let profile = await service.getUserProfile();
       console.log('getUserProfile returned, has profile:', !!profile);
 
       if (!profile) {
         console.log('User profile not found, creating one...');
         console.log('Calling createUserProfileIfNotExists');
         profile = await service.createUserProfileIfNotExists(user);
         console.log('createUserProfileIfNotExists returned, has profile:', !!profile);
         if (!profile) {
           throw new Error('Failed to create user profile');
         }
       }

       // Set these values as soon as we have them to prevent blank screen
       setUserProfile(profile);
       setDbService(service);
       console.log('Profile and DB service set');

       if (profile.status === 'suspended') {
         console.log('User suspended, signing out');
         console.warn('User account is suspended');
         await signOut();
         return;
       }

       console.log('Starting initialization');
       const initialized = await service.initialize();
       console.log('Initialization result:', initialized);
       if (!initialized) {
         console.error('Failed to initialize database service');
         throw new Error('Initialization failed');
       }

       await service.updateLastLogin();
       console.log('Last login updated');

       console.log('User session initialized:', {
         userId: user.id,
         email: user.email,
         role: profile.role,
         status: profile.status
       });
     } catch (error) {
       console.error('Error initializing user session:', error);
       // Reset loading state even if there's an error
       setLoading(false);
       // Attempt to sign out if there was a critical error
       try {
         await signOut();
       } catch (signOutError) {
         console.error('Error during sign out after initialization failure:', signOutError);
       }
       return;
     } finally {
       isHandlingSessionRef.current = false;
       setLoading(false);
       console.log('User initialization completed, loading set to false');
     }
   };

  initUser();
}, [user, signOut]);
 
   const login = async (email: string, password: string): Promise<User> => {
     const { data, error } = await supabase.auth.signInWithPassword({ email, password });
     if (error) throw error;
     if (!data.user) throw new Error('Login failed - no user returned');
     return data.user;
   };

   const signup = async (email: string, password: string, fullName: string): Promise<User> => {
     const { data, error } = await supabase.auth.signUp({ 
       email, 
       password,
       options: {
         data: {
           full_name: fullName
         }
       }
     });
     if (error) throw error;
     if (!data.user) throw new Error('Signup failed - no user returned');
     return data.user;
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
    signup,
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
    return <AuthScreen onAuthenticated={() => {}} />;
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