import React from 'react';
import { Users } from 'lucide-react';
import type { User, ChatGroup } from '../types';

interface UserListProps {
  users: User[];
  onSelect: (user: User) => void;
  selectedUser: User | null;
  onGroupSelect?: (group: ChatGroup) => void;
  // Optional: show a "Public Room" entry at the top
  showPublicRoom?: boolean;
  // Optional: handler when "Public Room" is selected
  onSelectPublic?: () => void;
}

const UserList: React.FC<UserListProps> = ({
  users,
  onSelect,
  selectedUser,
  onGroupSelect,
  showPublicRoom = false,
  onSelectPublic,
}) => (
  <div className="w-64 bg-gray-50 border-r overflow-y-auto">
    <div className="p-4 border-b bg-white">
      <div className="flex items-center gap-2">
        <Users className="text-gray-600" />
        <h2 className="font-semibold">Online Users</h2>
      </div>
    </div>
    <div className="p-2">
      <ul>
        {showPublicRoom && onSelectPublic && (
          <li
            className={`flex items-center gap-2 p-2 hover:bg-gray-100 cursor-pointer rounded-lg ${
              selectedUser === null ? 'bg-blue-100' : ''
            }`}
            onClick={onSelectPublic}
          >
            <div className="w-2 h-2 rounded-full bg-blue-500" />
            <span>Public Room</span>
          </li>
        )}

        {users.map((u) => (
          <li
            key={u.id}
            className={`flex items-center gap-2 p-2 hover:bg-gray-100 cursor-pointer rounded-lg ${
              selectedUser?.id === u.id ? 'bg-blue-100' : ''
            }`}
            onClick={() => onSelect(u)}
          >
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span>{u.username}</span>
            {u.status && <span className="ml-2 text-xs text-gray-500">{u.status}</span>}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

export default UserList;