import React from 'react';
import { useAuth } from '../AuthContext';
import Login from '../Login';

interface ProtectedRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  fallback 
}) => {
  const { currentUser, loading } = useAuth();

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl font-semibold text-gray-700">Loading...</div>
          <div className="text-sm text-gray-500 mt-2">Checking authentication status</div>
        </div>
      </div>
    );
  }

  // If user is not authenticated, show login or fallback
  if (!currentUser) {
    return fallback || <Login onLogin={() => {}} />;
  }

  // User is authenticated, render children
  return <>{children}</>;
};

export default ProtectedRoute;