import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';
import { AuthState, User } from '../types';

const API_URL = 'http://localhost:3000/auth';

axios.defaults.withCredentials = true;

const token = localStorage.getItem('token');
if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

export const useAuthStore = create<AuthState>()(persist<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isEmailVerified: false,
  verificationEmail: null,
  
  initAuth: async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        set({ 
          user: null, 
          isAuthenticated: false,
          isEmailVerified: false,
          verificationEmail: null
        });
        return false;
      }

      const response = await axios.get(`${API_URL}/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const userData = response.data;
      set({ 
        user: {
          id: userData.id,
          username: userData.username,
          email: userData.email,
          avatar: userData.picture,
          status: 'online',
          lastSeen: new Date(),
        }, 
        isAuthenticated: true,
        isEmailVerified: userData.emailVerified || false,
        verificationEmail: userData.email
      });
      return true;
    } catch (error) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      set({ 
        user: null, 
        isAuthenticated: false,
        isEmailVerified: false,
        verificationEmail: null
      });
      return false;
    }
  },

  login: async (email: string, password: string) => {
    try {
      const response = await axios.post(`${API_URL}/login`, { email, password });
      const { user, access_token } = response.data;
      
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      
      set({ 
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          avatar: user.picture,
          status: 'online',
          lastSeen: new Date(),
        }, 
        isAuthenticated: true, 
        isEmailVerified: user.emailVerified || false,
        verificationEmail: email 
      });
    } catch (error: any) {
      if (error.response?.data?.message === 'Please verify your email first') {
        set({ 
          verificationEmail: email,
          isAuthenticated: false,
          isEmailVerified: false,
          user: null
        });
      }
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data.message || 'Login failed');
      }
      throw error;
    }
  },

  signup: async (username: string, email: string, password: string) => {
    try {
      const response = await axios.post(`${API_URL}/signup`, {
        username,
        email,
        password,
      });
      
      set({ 
        verificationEmail: email,
        isAuthenticated: false,
        isEmailVerified: false,
        user: null
      });

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data.message || 'Signup failed');
      }
      throw error;
    }
  },

  googleLogin: async (token: string) => {
    try {
      const response = await axios.post(`${API_URL}/google/login`, { token });
      const { user, access_token } = response.data;

      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

      set({ 
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          avatar: user.picture,
          status: 'online',
          lastSeen: new Date(),
        }, 
        isAuthenticated: true,
        isEmailVerified: true,
        verificationEmail: user.email
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Google login failed');
    }
  },

  googleSignup: async (token: string) => {
    try {
      const response = await axios.post(`${API_URL}/google/signup`, { token });
      const { user, access_token, message } = response.data;
      
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

      set({ 
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          avatar: user.picture,
          status: 'online',
          lastSeen: new Date(),
        }, 
        isAuthenticated: true, 
        isEmailVerified: true,
        verificationEmail: user.email
      });
      
      return message;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data.message || 'Google signup failed');
      }
      throw error;
    }
  },

  verifyEmail: async (token: string) => {
    try {   
      const response = await axios.post(`${API_URL}/verify-email`, { token });
      const { user, access_token } = response.data;
      const currentEmail = get().verificationEmail;
      
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      
      set({ 
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          status: 'online',
          lastSeen: new Date(),
        }, 
        isAuthenticated: true, 
        isEmailVerified: true, 
        verificationEmail: currentEmail 
      });
      return true;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data.message || 'Email verification failed');
      }
      throw error;
    }
  },

  resendVerification: async () => {
    try {
      const email = get().verificationEmail;
      if (!email) throw new Error('No email to verify');
      await axios.post(`${API_URL}/resend-verification`, { email });
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to resend verification');    
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    set({ user: null, isAuthenticated: false, isEmailVerified: false, verificationEmail: null });
  },
}),
{ name: 'auth-store' }
));