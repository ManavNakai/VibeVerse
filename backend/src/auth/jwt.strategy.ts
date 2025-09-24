import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service'; // Import AuthService

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private authService: AuthService // Inject AuthService
  ) {
    const jwtSecret = configService.get<string>('JWT_SECRET');

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret,
      algorithms: ['HS256'], // Specify the algorithms you expect
    });
  }

  async validate(payload: any) {
    // Find user in your storage
    let user = null;
    for (const [email, userData] of this.authService.users.entries()) {
      if (userData.id === payload.sub) {
        user = userData;
        break;
      }
    } 
  
    if (!user) {
      throw new UnauthorizedException();
    }
  
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      picture: user.picture,
      emailVerified: user.emailVerified, // Make sure this is included
    };
  }
}