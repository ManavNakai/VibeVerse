export interface User {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  status?: string;
  lastSeen?: Date;
}

export interface Message {
  id?: string;
  sender: string;
  content: string;
  timestamp: string;
}

export interface ChatGroup {
  id: string;
  name: string;
  description?: string;
  avatar?: string;
  members: string[];
  admins: string[];
  createdAt: Date;
  lastActivity: Date;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  verificationEmail: string | null;
  verifyEmail: (token: string) => Promise<boolean>;
  resendVerification: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  signup: (username: string, email: string, password: string) => Promise<{ message: string }>;
  logout: () => void;
  initAuth: () => Promise<boolean>;
  googleSignup: (token: string) => Promise<any>;
  googleLogin: (token: string) => Promise<void>;
}

export interface Theme {
  primary: string;
  secondary: string;
}