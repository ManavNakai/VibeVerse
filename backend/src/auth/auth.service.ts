import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  public users = new Map<string, any>();
  public verificationTokens = new Map<string, string>();
  private transporter: nodemailer.Transporter;
  private googleClient: OAuth2Client;
  private isJwtFormat(token: string): boolean {
    return /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/.test(token);
  }

  constructor(private jwtService: JwtService, private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: this.configService.get('EMAIL_USER'),
        pass: this.configService.get('EMAIL_PASS'),
      },
    });

    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');

    if (!clientId || !clientSecret) {
      throw new Error('Google OAuth credentials are not properly configured');
    }

    this.googleClient = new OAuth2Client(clientId, clientSecret);
  }
  
  async validatePassword(password: string): Promise<boolean> {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
  }

  async validateToken(token: string) {
    try {
      const payload = await this.jwtService.verifyAsync(token);
      return this.users.get(payload.email);
    } catch {
      return null;
    }
  }
  
  async signup(username: string, email: string, password: string) {
    if (!await this.validatePassword(password)) {
      throw new Error('Password must contain at least 8 characters, including uppercase, lowercase, number and special character');
    }

    if (this.users.has(email)) {
      throw new UnauthorizedException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: crypto.randomUUID(),
      username,
      email,
      password: hashedPassword,
      emailVerified: false,
    };

    // Generate verification token
    const verificationToken = this.generateVerificationToken(email);
    this.verificationTokens.set(verificationToken, user.id);
    
    // Store user
    this.users.set(email, user);

    try {
      // Send verification email
      await this.sendVerificationEmail(email, verificationToken);
      
      return {
        message: 'Signup successful. Please check your email for verification.',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          emailVerified: user.emailVerified,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to send verification email: ${error.message}`);
      // Even if email fails, return success but log the error
      return {
        message: 'Signup successful. Verification email will be sent shortly.',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          emailVerified: user.emailVerified,
        },
      };
    }
  }
  
  async googleSignup(token: string): Promise<any> {
  const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');

  if (!token || !this.isJwtFormat(token)) {
    throw new UnauthorizedException('Invalid token format. Only Google ID tokens are accepted.');
  }

  try {
    const ticket = await this.googleClient.verifyIdToken({
      idToken: token,
      audience: clientId,
    });

    const payload = ticket.getPayload();
    if (!payload?.email) {
      throw new UnauthorizedException('Invalid Google token');
    }

    if (this.users.has(payload.email)) {
      throw new UnauthorizedException('Email already exists');
    }

    const user = {
      id: uuidv4(),
      username: payload.name,
      email: payload.email,
      googleId: payload.sub,
      emailVerified: true,
      picture: payload.picture,
    };

    this.users.set(payload.email, user);

    const accessToken = this.jwtService.sign({
      email: user.email,
      sub: user.id,
    });

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        picture: user.picture,
        emailVerified: true,
      },
      message: "Signup successful",
    };
  } catch (error) {
    this.logger.error('Google signup error:', error);
    throw new UnauthorizedException('Google authentication failed');
  }
}

  async verifyEmail(token: string) {
  const userId = this.verificationTokens.get(token);

  if (!userId) {
    throw new UnauthorizedException('Invalid or expired verification token');
  }

  // Find user by ID
  let userToVerify = null;
  let userEmail = null;

  for (const [email, user] of this.users.entries()) {
    if (user.id === userId) {
      userToVerify = user;
      userEmail = email;
      break;
    }
  }

  if (!userToVerify) {
    // Always remove the token if user not found
    this.verificationTokens.delete(token);
    throw new UnauthorizedException('User not found');
  }

  // Mark as verified if not already
  if (!userToVerify.emailVerified) {
    userToVerify.emailVerified = true;
    this.users.set(userEmail, userToVerify);
  }

  // Remove used token
  this.verificationTokens.delete(token);

  // Generate access token
  const access_token = this.jwtService.sign({
    sub: userToVerify.id,
    email: userToVerify.email,
  });

  return {
    message: 'Email verified successfully',
    user: {
      id: userToVerify.id,
      username: userToVerify.username,
      email: userToVerify.email,
      emailVerified: true,
    },
    access_token,
  };
}

  async login(email: string, password: string) {
    const user = this.users.get(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    //console.log(user.emailVerified);
    if (!user.emailVerified) {
      // Generate new verification token if needed
      const verificationToken = crypto.randomBytes(32).toString('hex');
      this.verificationTokens.set(verificationToken, user.id);
      await this.sendVerificationEmail(email, verificationToken);
      
      throw new UnauthorizedException('Please verify your email first');
    }

    const access_token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        emailVerified: user.emailVerified,
      },
      access_token,
    };
  }

  async googleLoginWithToken(token: string) {
  const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');

  if (!token || !this.isJwtFormat(token)) {
    throw new UnauthorizedException('Invalid token format. Only Google ID tokens are accepted.');
  }

  try {
    const ticket = await this.googleClient.verifyIdToken({
      idToken: token,
      audience: clientId,
    });

    const payload = ticket.getPayload();
    if (!payload?.email) {
      throw new UnauthorizedException('Invalid Google token');
    }

    const user = this.users.get(payload.email);
    if (!user) {
      throw new UnauthorizedException('User not found. Please sign up first.');
    }

    const accessToken = this.jwtService.sign({
      email: user.email,
      sub: user.id,
    });

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        picture: user.picture,
        emailVerified: user.emailVerified,
      },
    };
  } catch (error) {
    this.logger.error('Google login error:', error);
    throw new UnauthorizedException('Google authentication failed');
  }
}
  
  private async sendVerificationEmail(email: string, token: string) {
    // For development, just log the verification URL
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const verificationUrl = `${frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
    this.logger.log(`Verification URL for ${email}: ${verificationUrl}`);

    // In production, you would send an actual email
    if (process.env.NODE_ENV === 'production') {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: this.configService.get('EMAIL_USER'),
          pass: this.configService.get('EMAIL_PASS'),
        },
      });

      await transporter.sendMail({
        from: this.configService.get('EMAIL_USER'),
        to: email,
        subject: 'Verify your email address',
        html: `
          <h1>Email Verification</h1>
          <p>Click the link below to verify your email address:</p>
          <a href="${verificationUrl}">${verificationUrl}</a>
        `,
      });
    }
  }

  async resendVerification(email: string) {
    const user = this.users.get(email);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (user.emailVerified) {
      throw new UnauthorizedException('Email already verified');
    }

    const verificationToken = this.generateVerificationToken(email);
    this.verificationTokens.set(verificationToken, user.id);

    await this.sendVerificationEmail(email, verificationToken);
    return { message: 'Verification email sent' };
  }

  generateVerificationToken(email: string): string {
    return crypto
      .createHash('sha256')
      .update(email + Date.now().toString())
      .digest('hex');
  }
}
