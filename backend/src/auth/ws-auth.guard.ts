import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { AuthService } from './auth.service';
import { Socket } from 'socket.io';

@Injectable()
export class WsAuthGuard implements CanActivate {
  constructor(private authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const client: Socket = context.switchToWs().getClient();
      const token = client.handshake.auth.token;
      
      if (!token) {
        throw new WsException('Missing auth token');
      }

      const user = await this.authService.validateToken(token);
      if (!user) {
        throw new WsException('Invalid auth token');
      }

      return true;
    } catch (err) {
      throw new WsException('Unauthorized');
    }
  }
}