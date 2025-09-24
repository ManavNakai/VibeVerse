/*
  # Initial Schema Setup for Chat Application

  1. New Tables
    - users (extends Supabase auth.users)
      - id (uuid, matches auth.users.id)
      - username (text)
      - status (enum)
      - last_seen (timestamp)
      - avatar_url (text)
    
    - chats
      - id (uuid)
      - created_at (timestamp)
      - updated_at (timestamp)
      - is_group (boolean)
      - name (text, for group chats)
    
    - chat_participants
      - chat_id (uuid)
      - user_id (uuid)
      - joined_at (timestamp)
      - is_admin (boolean)
    
    - messages
      - id (uuid)
      - chat_id (uuid)
      - sender_id (uuid)
      - content (text)
      - type (enum)
      - created_at (timestamp)
      - updated_at (timestamp)
      - file_url (text)
      - file_type (text)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
*/

-- Create custom types
CREATE TYPE user_status AS ENUM ('online', 'away', 'offline');
CREATE TYPE message_type AS ENUM ('text', 'image', 'file');

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  username text NOT NULL UNIQUE,
  status user_status DEFAULT 'offline',
  last_seen timestamptz DEFAULT now(),
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create chats table
CREATE TABLE IF NOT EXISTS chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  is_group boolean DEFAULT false,
  name text -- NULL for direct chats
);

-- Create chat participants table
CREATE TABLE IF NOT EXISTS chat_participants (
  chat_id uuid REFERENCES chats(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  joined_at timestamptz DEFAULT now(),
  is_admin boolean DEFAULT false,
  PRIMARY KEY (chat_id, user_id)
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid REFERENCES chats(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES users(id) ON DELETE SET NULL,
  content text,
  type message_type DEFAULT 'text',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  file_url text,
  file_type text
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own data and chat participants"
  ON users
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid() OR
    id IN (
      SELECT user_id FROM chat_participants cp
      WHERE cp.chat_id IN (
        SELECT chat_id FROM chat_participants
        WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update their own data"
  ON users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Chat participants can view their chats"
  ON chats
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT chat_id FROM chat_participants
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Chat participants can view participants"
  ON chat_participants
  FOR SELECT
  TO authenticated
  USING (
    chat_id IN (
      SELECT chat_id FROM chat_participants
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Chat participants can view messages"
  ON messages
  FOR SELECT
  TO authenticated
  USING (
    chat_id IN (
      SELECT chat_id FROM chat_participants
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can send messages to their chats"
  ON messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid() AND
    chat_id IN (
      SELECT chat_id FROM chat_participants
      WHERE user_id = auth.uid()
    )
  );