# Real-time Chat Application

A modern, secure, and feature-rich chat application built with React, NestJS, Socket.IO, and Supabase.

## Features

- Real-time messaging
- User authentication (Email & Google OAuth)
- Group chat functionality
- File sharing and image uploads
- Message reactions and status indicators
- Typing indicators
- Online/offline status
- Message encryption
- Responsive design

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Socket.IO Client
- **Backend**: NestJS, Socket.IO
- **Database**: Supabase (PostgreSQL)
- **Authentication**: JWT, Google OAuth
- **File Storage**: Local(development) and Supabase(Production) Storage

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Supabase account
- Gmail account (for email notifications)

## Getting Started

1. **Clone the repository**
```bash
git clone <https://github.com/ManavNakai/VibeVerse>
cd chat-application
```

2. **Install dependencies**
```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..
```

3. **Set up Supabase**
- Create a new Supabase project
- Copy your project URL and anon key
- Click "Connect to Supabase" button in the StackBlitz interface
- The database schema will be automatically created

4. **Configure environment variables**
Create `.env` file in the root directory:
```env
# Supabase Configuration
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_GOOGLE_CLIENT_ID=your-google-client-id

# Backend Configuration
PORT=3000
JWT_SECRET=your-jwt-secret-key
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-email-app-password
ENCRYPTION_KEY=your-encryption-key
```

5. **Start the development servers**
```bash
# Start frontend
npm run dev

# Start backend (in a new terminal)
cd backend
npm run start:dev
```

The frontend will be available at `http://localhost:5173` and the backend at `http://localhost:3000`.

## Environment Variables

### Frontend Variables
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `VITE_GOOGLE_CLIENT_ID`: Google OAuth client ID

### Backend Variables
- `PORT`: Server port number
- `JWT_SECRET`: Secret key for JWT tokens
- `EMAIL_USER`: Gmail account for sending emails
- `EMAIL_PASS`: Gmail app-specific password
- `ENCRYPTION_KEY`: Key for message encryption

## Project Structure

```
├── src/                 # Frontend source code
│   ├── components/      # React components
│   ├── pages/           # Page components
│   ├── store/           # State management
│   ├── types/           # TypeScript types
│   └── lib/             # Utility functions
├── backend/             # Backend source code
│   ├── src/             # NestJS source code
│   └── test/            # Backend tests
└── supabase/            # Supabase configurations
    └── migrations/      # Database migrations
```

## Security Features

- JWT-based authentication
- Password strength validation
- Message encryption
- Row Level Security in Supabase
- Protected routes
- Secure session management

## Development Guidelines

1. **Code Style**
   - Use TypeScript for type safety
   - Follow ESLint and Prettier configurations
   - Write meaningful component and variable names

2. **Git Workflow**
   - Create feature branches
   - Write descriptive commit messages
   - Review code before merging

3. **Testing**
   - Write unit tests for components
   - Test real-time functionality
   - Verify security measures

## Production Deployment

1. Build the frontend:
```bash
npm run build
```

2. Build the backend:
```bash
cd backend
npm run build
```

3. Set up production environment variables
4. Deploy frontend to your preferred hosting service
5. Deploy backend to a Node.js hosting platform

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, email [vibeverseapp@gmail.com] or create an issue in the repository.