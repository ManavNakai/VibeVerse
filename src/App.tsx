import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import LoginPage from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ChatPage } from './pages/ChatPage';
import { EmailVerificationPage } from './pages/EmailVerificationPage';

function App() {
  const { isAuthenticated, isEmailVerified, initAuth } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  const [authInitialized, setAuthInitialized] = useState(false);

  useEffect(() => {
    const initialize = async () => {
      try {
        await initAuth();
      } finally {
        setIsLoading(false);
        setAuthInitialized(true);
      }
    };
    initialize();
  }, [initAuth]);

  if (isLoading || !authInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route 
          path="/login" 
          element={
            isAuthenticated && isEmailVerified ? 
            <Navigate to="/chat" replace /> : 
            isAuthenticated && !isEmailVerified ?
            <Navigate to="/verify-email" replace /> :
            <LoginPage />
          } 
        />
        <Route 
          path="/signup" 
          element={
            isAuthenticated && isEmailVerified ? 
            <Navigate to="/chat" replace /> : 
            isAuthenticated && !isEmailVerified ?
            <Navigate to="/verify-email" replace /> :
            <SignupPage />
          } 
        />
        <Route path="/verify-email" element={<EmailVerificationPage />} />
        <Route 
          path="/chat" 
          element={
            !isAuthenticated ? 
            <Navigate to="/login" replace /> : 
            !isEmailVerified ? 
            <Navigate to="/verify-email" replace /> : 
            <ChatPage />
          } 
        />
        <Route 
          path="/" 
          element={
            !isAuthenticated ? 
            <Navigate to="/login" replace /> :
            !isEmailVerified ?
            <Navigate to="/verify-email" replace /> :
            <Navigate to="/chat" replace />
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;