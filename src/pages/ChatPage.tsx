import React, { useEffect, useState } from 'react';
import { MessageCircle, LogOut, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ChatMessage } from '../components/ChatMessage';
import { ChatInput } from '../components/ChatInput';
import UserList from '../components/UserList';
import { UserSearch } from '../components/UserSearch';
import { GroupChat } from '../components/GroupChat';
import { useAuthStore } from '../store/authStore';
import { io, Socket } from 'socket.io-client';
import type { Message, User, ChatGroup } from '../types';

const socket: Socket = io('http://localhost:3000', { autoConnect: false });

const ChatPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedChat, setSelectedChat] = useState<'group' | 'direct' | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<ChatGroup | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;

    // Attach token to handshake for guarded events (WsAuthGuard)
    const token = localStorage.getItem('token') || undefined;
    socket.auth = { token };

    if (!socket.connected) socket.connect();

    socket.emit('join', { username: user.username });

    const handleMessage = (message: Message) => {
      setMessages(prev => [...prev, message]);
    };

    // Accept usernames (string[]) or full users (User[]) from server, keep your User[] shape
    const handleUsers = (updatedUsers: any) => {
      const normalizeToUsers = (names: string[]): User[] =>
        names
          .filter((name) => name && name !== user.username)
          .map((name) => ({
            id: name, // fallback id (not used for routing anymore)
            username: name,
            email: '',
            status: 'online',
            lastSeen: new Date(),
          }));

      let nextUsers: User[] = [];
      if (Array.isArray(updatedUsers) && updatedUsers.length > 0) {
        if (typeof updatedUsers[0] === 'string') {
          nextUsers = normalizeToUsers(updatedUsers as string[]);
        } else {
          // Already User[]; filter out self and normalize dates
          nextUsers = (updatedUsers as User[])
            .filter((u) => u.username !== user.username)
            .map((u) => ({
              ...u,
              email: u.email ?? '',
              lastSeen: u.lastSeen ? new Date(u.lastSeen) : new Date(),
            }));
        }
      }
      setUsers(nextUsers);
    };

    const handleGroupCreated = (group: ChatGroup) => {
      setSelectedGroup(group);
      setSelectedChat('group');
    };

    const handleGroupMessage = (message: Message) => {
      setMessages(prev => [...prev, message]);
    };

    socket.on('message', handleMessage);
    socket.on('users', handleUsers);
    socket.on('groupCreated', handleGroupCreated);
    socket.on('groupMessage', handleGroupMessage);

    return () => {
      socket.off('message', handleMessage);
      socket.off('users', handleUsers);
      socket.off('groupCreated', handleGroupCreated);
      socket.off('groupMessage', handleGroupMessage);
      socket.disconnect();
    };
  }, [user]);

  const handleSendMessage = (content: string) => {
    if (content.trim() && user) {
      if (selectedChat === 'direct' && selectedUser) {
        // Route by username (backend maps username -> socketId)
        socket.emit('privateMessage', {
          content,
          to: selectedUser.username,
          from: user.username,
        });
      } else if (selectedChat === 'group' && selectedGroup) {
        socket.emit('groupMessage', {
          content,
          groupId: selectedGroup.id,
        });
      } else {
        socket.emit('message', {
          content,
          sender: user.username,
          timestamp: new Date().toISOString(),
        });
      }
    }
  };

  const handleCreateGroup = (selectedUsers: User[]) => {
    if (user) {
      // If your backend expects usernames, map to username here.
      socket.emit('createGroup', {
        members: [...selectedUsers.map(u => u.username), user.username],
      });
    }
  };

  const handleUserSelect = (u: User) => {
    setSelectedUser(u);
    setSelectedGroup(null);
    setSelectedChat('direct');
    setShowSearch(false);
    setMessages([]);
  };

  const handleGroupSelect = (group: ChatGroup) => {
    setSelectedGroup(group);
    setSelectedUser(null);
    setSelectedChat('group');
    setShowSearch(false);
    setMessages([]);
  };

  const handleLogout = () => {
    socket.disconnect();
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <div className="w-80 bg-white border-r flex flex-col">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="text-blue-500" />
              <h1 className="text-xl font-bold">Chat</h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSearch(!showSearch)}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
              >
                <Search size={20} />
              </button>
              <button
                onClick={handleLogout}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>

        {showSearch ? (
          <UserSearch
            onSearch={() => {}}
            onUserSelect={handleUserSelect}
            onCreateGroup={handleCreateGroup}
            currentUser={user!}
            allUsers={users}
          />
        ) : (
          <UserList
            users={users}
            onSelect={handleUserSelect}
            selectedUser={selectedUser}
            onGroupSelect={handleGroupSelect}
          />
        )}
      </div>

      <div className="flex-1 flex flex-col">
        {selectedChat === 'direct' && selectedUser ? (
          <>
            <header className="p-4 bg-white border-b">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                  {selectedUser.avatar ? (
                    <img
                      src={selectedUser.avatar}
                      alt={selectedUser.username}
                      className="w-full h-full rounded-full"
                    />
                  ) : (
                    <span className="text-gray-500 text-lg">
                      {selectedUser.username[0].toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <h2 className="font-semibold">{selectedUser.username}</h2>
                  <p className="text-sm text-gray-500">
                    {selectedUser.status === 'online' ? 'Online' : 'Offline'}
                  </p>
                </div>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message, index) => (
                <ChatMessage
                  key={index}
                  message={message}
                  isOwnMessage={message.sender === user?.username}
                />
              ))}
            </div>

            <ChatInput onSend={handleSendMessage} />
          </>
        ) : selectedChat === 'group' && selectedGroup ? (
          <GroupChat
            group={selectedGroup}
            groupName={selectedGroup.name}
            messages={messages}
            currentUser={user!}
            onSendMessage={handleSendMessage}
            onLeaveGroup={() => {
              setSelectedGroup(null);
              setSelectedChat(null);
              setMessages([]);
            }}
            onAddMembers={(members: User[]) => {
              socket.emit('addGroupMembers', {
                groupId: selectedGroup.id,
                // If backend expects usernames:
                memberIds: members.map(m => m.username),
              });
            }}
          >
            {/* You can put additional children here if needed */}
          </GroupChat>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <MessageCircle className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900">
                No chat selected
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Select a user or group to start chatting
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export { ChatPage };