import React, { useState } from 'react';
import { Search, Users, Plus } from 'lucide-react';
import type { User } from '../types';

interface UserSearchProps {
  onSearch: (query: string) => void;
  onUserSelect: (user: User) => void;
  onCreateGroup: (selectedUsers: User[]) => void;
  currentUser: User;
  allUsers: User[];
}

export const UserSearch: React.FC<UserSearchProps> = ({
  onSearch,
  onUserSelect,
  onCreateGroup,
  currentUser,
  allUsers,
}) => {
  const [query, setQuery] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [groupName, setGroupName] = useState('');

  const filteredUsers = allUsers.filter(
    (user) =>
      user.id !== currentUser.id &&
      (user.username.toLowerCase().includes(query.toLowerCase()) ||
        user.email?.toLowerCase().includes(query.toLowerCase()))
  );

  const handleUserToggle = (user: User) => {
    setSelectedUsers((prev) =>
      prev.find((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user]
    );
  };

  const handleCreateGroup = () => {
    if (selectedUsers.length >= 2 && groupName.trim()) {
      onCreateGroup([...selectedUsers]);
      setSelectedUsers([]);
      setGroupName('');
      setIsCreatingGroup(false);
    }
  };

  return (
    <div className="p-4 border-b">
      <div className="flex items-center gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search users..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              onSearch(e.target.value);
            }}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          onClick={() => setIsCreatingGroup(!isCreatingGroup)}
          className={`p-2 rounded-lg ${
            isCreatingGroup ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'
          }`}
        >
          <Users size={20} />
        </button>
      </div>

      {isCreatingGroup && (
        <div className="mb-4">
          <input
            type="text"
            placeholder="Enter group name"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg mb-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex flex-wrap gap-2 mb-2">
            {selectedUsers.map((user) => (
              <div
                key={user.id}
                className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm flex items-center gap-1"
              >
                {user.username}
                <button
                  onClick={() => setSelectedUsers((prev) => prev.filter((u) => u.id !== user.id))}
                  className="text-blue-800 hover:text-blue-900"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={handleCreateGroup}
            disabled={selectedUsers.length < 2 || !groupName.trim()}
            className="w-full py-2 bg-blue-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Create Group
          </button>
        </div>
      )}

      <div className="space-y-2">
        {filteredUsers.map((user) => (
          <div
            key={user.id}
            onClick={() => handleUserToggle(user)}
            className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer ${
              selectedUsers.find((u) => u.id === user.id)
                ? 'bg-blue-50'
                : 'hover:bg-gray-50'
            }`}
          >
            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
              {user.avatar ? (
                <img src={user.avatar} alt={user.username} className="w-full h-full rounded-full" />
              ) : (
                <span className="text-gray-500 text-lg">{user.username[0].toUpperCase()}</span>
              )}
            </div>
            <div className="flex-1">
              <h3 className="font-medium">{user.username}</h3>
              {user.email && <p className="text-sm text-gray-500">{user.email}</p>}
            </div>
            {isCreatingGroup && (
              <div
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  selectedUsers.find((u) => u.id === user.id)
                    ? 'border-blue-500 bg-blue-500 text-white'
                    : 'border-gray-300'
                }`}
              >
                {selectedUsers.find((u) => u.id === user.id) && <Plus size={16} />}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};