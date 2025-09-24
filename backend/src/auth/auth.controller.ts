import { Controller, Post, Body, UseGuards, Req, Get, Query, Res, Headers } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from '@nestjs/passport';
import { Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  async getProfile(@Req() req: any) {
    const user = req.user;
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    picture: user.picture,
    emailVerified: user.emailVerified,
  };
  }
  
  @Post('signup')
  async signup(@Body() body: { username: string; email: string; password: string }) {
    return this.authService.signup(body.username, body.email, body.password);
  }

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    return this.authService.login(body.email, body.password);
  }

  @Post('google/signup')
  async googleSignup(@Body() body: { token: string }, @Res() res: Response) {
    try {
      const result = await this.authService.googleSignup(body.token);
      res.header('Access-Control-Allow-Origin', 'http://localhost:5173');
      res.header('Access-Control-Allow-Credentials', 'true');
      return res.json(result);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  }

  @Post('google/login')
  async googleLoginWithToken(@Body() body: { token: string }, @Res() res: Response) {
    try {
      const result = await this.authService.googleLoginWithToken(body.token);
      res.header('Access-Control-Allow-Origin', 'http://localhost:5173');
      res.header('Access-Control-Allow-Credentials', 'true');
      return res.json(result);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  }

  @Post('verify-email')
  async postVerifyEmail(@Body() body: { token: string }) {
    return this.authService.verifyEmail(body.token);
  }
  
  // GET verify is the link sent in email; redirect to FE route with token
  @Get('verify-email')
  async getVerifyEmail(@Query('token') token: string, @Res() res: Response) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    // Redirect to frontend verification page with token for SPA to complete flow
    return res.redirect(`${frontendUrl}/verify-email?token=${encodeURIComponent(token)}`);
  }
  
  @Post('resend-verification')
  async resendVerification(@Body() body: { email: string }) {
    return this.authService.resendVerification(body.email);
  }
}