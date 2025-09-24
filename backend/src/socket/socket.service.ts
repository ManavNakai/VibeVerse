import { Injectable } from '@nestjs/common';
import { WebSocket } from 'ws';
import { Socket } from 'socket.io';

@Injectable()
export class SocketService {
  private clients: Map<string, { socket: Socket; userId?: string }> = new Map();

  addClient(clientId: string, socket: Socket) {
    this.clients.set(clientId, { socket });
    console.log(`Client connected: ${clientId}`);
  }

  removeClient(clientId: string) {
    this.clients.delete(clientId);
    console.log(`Client disconnected: ${clientId}`);
  }

  authenticateClient(clientId: string, userId: string) {
    const client = this.clients.get(clientId);
    if (client) {
      client.userId = userId;
      console.log(`Client authenticated: ${clientId} (User: ${userId})`);
    }
  }

  getAuthenticatedClients(): string[] {
    return Array.from(this.clients.entries())
      .filter(([_, client]) => client.userId)
      .map(([clientId]) => clientId);
  }
}