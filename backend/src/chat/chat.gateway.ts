import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { WsAuthGuard } from '../auth/ws-auth.guard';
import { SocketService } from '../socket/socket.service';
import { AuthService } from '../auth/auth.service';
import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

interface Message {
  id: string;
  content: string;            // send plaintext to clients
  sender: string;
  timestamp: string;          // ISO string for frontend
  type: 'text' | 'image' | 'file';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  reactions?: { emoji: string; users: string[]; }[];
  status: 'sent' | 'delivered' | 'read';
  groupId?: string;
}

interface ChatGroup {
  id: string;
  name: string;
  members: string[]; // keep as usernames or socketIds consistently (you currently push client.id)
  admins: string[];
  createdAt: Date;
  lastActivity: Date;
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // clientId -> { username, status }
  private users: Map<string, { username: string; status: string }> = new Map();
  // username -> socketId (enables routing by username)
  private usernameToSocket: Map<string, string> = new Map();

  private groups: Map<string, ChatGroup> = new Map();
  private typingUsers: Map<string, boolean> = new Map();
  private encryptionKey: string;

  constructor(
    private socketService: SocketService,
    private authService: AuthService,
  ) {
    this.encryptionKey = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
  }

  async handleConnection(client: Socket) {
    try {
      this.socketService.addClient(client.id, client);
    } catch (error) {
      client.disconnect();
      console.error('Connection error:', error);
    }
  }

  handleDisconnect(client: Socket) {
    const user = this.users.get(client.id);
    if (user) {
      // clean up both maps
      this.users.delete(client.id);
      const mapped = this.usernameToSocket.get(user.username);
      if (mapped === client.id) this.usernameToSocket.delete(user.username);
      this.updateUserList();
    }
    this.socketService.removeClient(client.id);
  }

  // Optional auth handshake event (kept as-is to match your guard/service)
  @UseGuards(WsAuthGuard)
  @SubscribeMessage('authenticate')
  async handleAuthentication(client: Socket, token: string) {
    try {
      const user = await this.authService.validateToken(token);
      if (user) {
        this.socketService.authenticateClient(client.id, user.id);
        client.emit('authenticated', { success: true });
      } else {
        throw new Error('Invalid token');
      }
    } catch (error) {
      client.emit('authenticated', { 
        success: false, 
        error: 'Authentication failed' 
      });
      client.disconnect();
    }
  }

  // Register the username for routing and presence
  @SubscribeMessage('join')
  handleJoin(client: Socket, payload: { username: string }) {
    const username = (payload?.username || '').trim();
    if (!username) return;

    // if username already connected elsewhere, replace older mapping
    const prevSocketId = this.usernameToSocket.get(username);
    if (prevSocketId && prevSocketId !== client.id) {
      try {
        this.server.to(prevSocketId).emit('forceDisconnect');
      } catch {}
    }

    this.users.set(client.id, { username, status: 'online' });
    this.usernameToSocket.set(username, client.id);
    this.updateUserList();
  }

  @SubscribeMessage('createGroup')
  handleCreateGroup(client: Socket, payload: { name: string; members: string[] }) {
    const group: ChatGroup = {
      id: uuidv4(),
      name: payload.name,
      members: payload.members, // NOTE: decide on usernames vs socketIds and use consistently
      admins: [client.id],
      createdAt: new Date(),
      lastActivity: new Date(),
    };

    this.groups.set(group.id, group);
    this.server.emit('groupCreated', group);
  }

  @SubscribeMessage('joinGroup')
  handleJoinGroup(client: Socket, payload: { groupId: string }) {
    const group = this.groups.get(payload.groupId);
    if (group && !group.members.includes(client.id)) {
      group.members.push(client.id);
      this.groups.set(group.id, group);
      this.server.emit('groupUpdated', group);
    }
  }

  @SubscribeMessage('leaveGroup')
  handleLeaveGroup(client: Socket, payload: { groupId: string }) {
    const group = this.groups.get(payload.groupId);
    if (group) {
      group.members = group.members.filter(id => id !== client.id);
      if (group.members.length === 0) {
        this.groups.delete(group.id);
      } else {
        this.groups.set(group.id, group);
      }
      this.server.emit('groupUpdated', group);
    }
  }

  // PUBLIC chat (no user selected)
  @SubscribeMessage('message')
  handleMessage(
    client: Socket,
    payload: { content: string; type: 'text' | 'image' | 'file'; file?: any }
  ) {
    const user = this.users.get(client.id);
    if (!user) return;

    const message: Message = {
      id: uuidv4(),
      // IMPORTANT: send plaintext to clients (clients cannot decrypt your AES payload)
      content: payload.content,
      sender: user.username,
      timestamp: new Date().toISOString(),
      type: payload.type,
      status: 'sent',
    };

    if (payload.type !== 'text' && payload.file) {
      message.fileUrl = payload.file.url;
      message.fileName = payload.file.name;
      message.fileSize = payload.file.size;
    }

    // Broadcast to everyone (including sender for echo)
    this.server.emit('message', message);
  }

  // DIRECT (private) chat by username
  @SubscribeMessage('privateMessage')
  handlePrivateMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { content: string; to: string; type?: 'text' | 'image' | 'file'; file?: any }
  ) {
    const fromUser = this.users.get(client.id);
    if (!fromUser) return;

    const toUsername = (payload?.to || '').trim();
    const toSocketId = this.usernameToSocket.get(toUsername);

    const message: Message = {
      id: uuidv4(),
      content: payload.content,              // plaintext for client
      sender: fromUser.username,
      timestamp: new Date().toISOString(),
      type: payload.type || 'text',
      status: 'sent',
    };

    if (toSocketId) {
      this.server.to(toSocketId).emit('message', message);
    }

    // Echo to sender so they see their own message in the thread
    client.emit('message', message);
  }

  @SubscribeMessage('typing')
  handleTyping(client: Socket, payload: { isTyping: boolean }) {
    const user = this.users.get(client.id);
    if (user) {
      this.typingUsers.set(client.id, payload.isTyping);
      this.server.emit('userTyping', {
        username: user.username,
        isTyping: payload.isTyping,
      });
    }
  }

  // Emit usernames list so both sessions can see each other
  private updateUserList() {
    const usernames: string[] = Array.from(this.users.values())
      .map(u => u.username)
      .filter(Boolean);
    this.server.emit('users', usernames);
  }

  // AES helpers kept for future storage-at-rest; not used for live emission
  private encryptMessage(content: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(this.encryptionKey, 'hex'), iv);
    let encrypted = cipher.update(content, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${encrypted}:${authTag.toString('hex')}`;
  }

  private decryptMessage(encryptedContent: string): string {
    const [ivHex, encrypted, authTagHex] = encryptedContent.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(this.encryptionKey, 'hex'), iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
}