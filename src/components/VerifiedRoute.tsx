import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const VerifiedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isEmailVerified } = useAuthStore();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!isEmailVerified) {
    return <Navigate to="/verify-email" replace />;
  }
  return <>{children}</>;
};

export default VerifiedRoute;