import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const EmailVerificationPage: React.FC = () => {
  const [status, setStatus] = useState<'pending' | 'success' | 'error'>('pending');
  const [message, setMessage] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, verifyEmail, resendVerification, verificationEmail, isAuthenticated, isEmailVerified } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated && isEmailVerified) {
      navigate('/chat', { replace: true });
      return;
    }

    const token = searchParams.get('token');
    if (token) {
      setVerifying(true);
      verifyEmail(token)
        .then(() => {
          setStatus('success');
          setMessage('Email verified successfully! Redirecting...');
          setTimeout(() => navigate('/chat', { replace: true }), 1500);
        })
        .catch((error) => {
          setStatus('error');
          setMessage(error.response?.data?.message || 'Verification failed');
        })
        .finally(() => {
          setVerifying(false);
        });
    }
    
  }, [searchParams, verifyEmail, isAuthenticated, navigate, isEmailVerified]);

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      return('Verification email has been resent. Please check your inbox.');
    } catch (error) {
      return('Failed to resend verification email. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded shadow text-center">
        <div className="mb-4 text-blue-500 text-4xl">📧</div>
        <h2 className="text-xl font-bold mb-2">Verify your email</h2>
        {verifying ? (
          <p className="mb-4">Verifying your email...</p>
        ) : message ? (
          <p className={`mb-4 ${message.includes('success') ? 'text-green-500' : 'text-red-500'}`}>
            {message}
          </p>
        ) : (
          <p className="mb-4">
            Please check your email {verificationEmail && `(${verificationEmail})`} for the verification link.
          </p>
        )}
        {!verifying && !message.includes('success') && (
          <button 
            onClick={handleResendVerification}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Resend verification email
          </button>
        )}
        <p className="mt-4 text-sm text-gray-500">
          Didn't receive the email? Check your spam folder or click the button above to resend.
        </p>
      </div>
    </div>
  );
};

export { EmailVerificationPage };