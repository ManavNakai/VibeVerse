import React, { useState } from 'react';
import { MoreVertical, Users } from 'lucide-react';
import { ChatGroup, User, Message } from '../types';

interface GroupChatProps {
  group: ChatGroup;
  groupName: string;
  messages: Message[];
  currentUser: User;
  onSendMessage: (content: string) => void;
  onLeaveGroup: () => void;
  onAddMembers: (members: User[]) => void; // <-- Fix here
  children?: React.ReactNode;
}

export const GroupChat: React.FC<GroupChatProps> = ({
  group,
  groupName, 
  children,
  messages,
  currentUser,
  onSendMessage,
  onLeaveGroup,
  onAddMembers,
}) => {
  const [message, setMessage] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  groupName = group.name || groupName;
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      onSendMessage(message);
      setMessage('');
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
            {group.avatar ? (
              <img src={group.avatar} alt={groupName} className="w-full h-full rounded-full" />
            ) : (
              <Users className="text-gray-500" size={20} />
            )}
          </div>
          <div>
            <h2 className="font-semibold">{groupName}</h2>
            <p className="text-sm text-gray-500">{group.members.length} members</p>
          </div>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <MoreVertical size={20} />
          </button>
          {showMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-1 z-10">
              <button
                onClick={() => onAddMembers([])}
                className="w-full px-4 py-2 text-left hover:bg-gray-100"
              >
                Add Members
              </button>
              <button
                onClick={() => onLeaveGroup()}
                className="w-full px-4 py-2 text-left text-red-500 hover:bg-gray-100"
              >
                Leave Group
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${
              message.sender === currentUser.username ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-[70%] rounded-lg px-4 py-2 ${
                message.sender === currentUser.username
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200'
              }`}
            >
              <p className="text-sm font-medium">{message.sender}</p>
              <p>{message.content}</p>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleSend} className="p-4 border-t">
        <div className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={!message.trim()}
            className="px-4 py-2 bg-blue-500 text-white rounded-full disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
};

interface SimpleGroupChatProps {
  groupName: string;
  children: React.ReactNode;
}

export const SimpleGroupChat: React.FC<SimpleGroupChatProps> = ({ groupName, children }) => (
  <div className="flex flex-col h-full">
    <div className="p-4 border-b font-bold">{groupName}</div>
    <div className="flex-1 overflow-y-auto">{children}</div>
  </div>
);

export default GroupChat;