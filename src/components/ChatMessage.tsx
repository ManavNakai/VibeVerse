import React from 'react';
import type { Message } from '../types';

interface ChatMessageProps {
  message: Message;
  isOwnMessage: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, isOwnMessage }) => (
  <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} mb-2`}>
    <div
      className={`px-4 py-2 rounded-lg ${
        isOwnMessage ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-900'
      }`}
    >
      <div className="text-xs text-gray-500">{message.sender}</div>
      <div>{message.content}</div>
      <div className="text-xs text-gray-400 text-right">
        {new Date(message.timestamp).toLocaleTimeString()}
      </div>
    </div>
  </div>
);