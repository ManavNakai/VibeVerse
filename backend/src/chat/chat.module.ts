import { Module } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { SocketService } from '../socket/socket.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  providers: [ChatGateway, SocketService],
  exports: [ChatGateway],
})
export class ChatModule {}