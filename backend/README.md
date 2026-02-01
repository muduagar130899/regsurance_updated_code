# Node.js Express Application with MongoDB

This project is a Node.js Express application with MongoDB integration for authentication and session management.

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

## 🔧 Installation

1. **Clone and install dependencies:**
   ```bash
   cd node-project
   npm install
   ```

2. **Set up environment variables:**
   Copy `.env` file and update with your MongoDB connection:
   ```bash
   MONGODB_URI=mongodb://localhost:27017
   DB_NAME=node_project_db
   ```

3. **Install and start MongoDB:**
   - **Local MongoDB:** [Download and install MongoDB](https://docs.mongodb.com/manual/installation/)
   - **MongoDB Atlas:** [Create a free cluster](https://www.mongodb.com/cloud/atlas)

## 🚀 Quick Start

1. **Test database connection:**
   ```bash
   node test-db.js
   ```

2. **Start the application:**
   ```bash
   npm start
   # or for development with auto-reload
   npm run dev
   ```

4. **Open browser:**
   Navigate to `http://localhost:3000`

## 🎯 API Endpoints

### Authentication
- `POST /auth/login` - User login
- `POST /auth/logout` - User logout
- `GET /auth/me` - Get current user info
- `GET /auth/status` - Check auth status
- `GET /auth/sessions` - Get active sessions (admin only)
- `DELETE /auth/sessions/:token` - Revoke session (admin only)

### User Management (Admin Only)
- `POST /auth/users` - Create new user
- `GET /auth/users` - Get all users (with pagination & filtering)
- `PUT /auth/users/:id` - Update user
- `DELETE /auth/users/:id` - Delete user

### Public Endpoints (No Authentication Required)
- `GET /auth/public/users` - Get public user list (limited fields)

### System
- `GET /health` - Health check (includes database status)
- `GET /api/status` - Application status
- `GET /api/info` - Application info

## 👥 Default Users

You can login with:

- **Admin:** `admin` / `admin123`
- **User:** `user` / `user123`
- **Moderator:** `moderator` / `mod123`

## 🗄️ Database Commands

```bash
# Database is automatically synced on startup

# Database is automatically managed by Sequelize

# Test user management API
npm run test:users

# Test public users API (no auth required)
npm run test:public

# Test database connection
npm run test:db
```

## 📚 User Management API

### Create User (Admin Only)
```bash
POST /auth/users
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "username": "newuser",
  "email": "newuser@example.com", 
  "password": "password123",
  "role": "user",
  "profile": {
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

### Get All Users (Admin Only)
```bash
GET /auth/users?page=1&limit=10&role=user&search=john
Authorization: Bearer <admin_token>
```

Query Parameters:
- `page` - Page number (default: 1)
- `limit` - Users per page (default: 10)
- `role` - Filter by role (admin, user, moderator)
- `isActive` - Filter by active status (true/false)
- `search` - Search in username, email, firstName, lastName

### Update User (Admin Only)
```bash
PUT /auth/users/:id
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "role": "moderator",
  "isActive": true,
  "profile": {
    "firstName": "Updated Name"
  }
}
```

### Delete User (Admin Only)
```bash
DELETE /auth/users/:id
Authorization: Bearer <admin_token>
```

Note: Admins cannot delete their own account.

## 🌐 Public Users API

### Get Public Users List (No Authentication Required)
```bash
GET /auth/public/users?page=1&limit=10&role=user&search=john
```

Query Parameters:
- `page` - Page number (default: 1)
- `limit` - Users per page (default: 10, max: 50)
- `role` - Filter by role (admin, user, moderator)
- `search` - Search in username, firstName, lastName

**Response:**
```json
{
  "success": true,
  "users": [
    {
      "id": "user_id",
      "username": "johndoe",
      "role": "user",
      "profile": {
        "firstName": "John",
        "lastName": "Doe",
        "avatar": "avatar_url",
        "displayName": "John Doe"
      },
      "memberSince": "2025-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalUsers": 50,
    "usersPerPage": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

**Security Notes:**
- ✅ Only shows active users
- ✅ Email addresses are hidden
- ✅ Password hashes are excluded
- ✅ Login attempts/locks are not exposed
- ✅ Limited to basic profile information
```

## 📁 Project Structure

```
├── config/
│   └── database.js          # MongoDB configuration
├── models/
│   └── index.js             # Mongoose models (User, Session)
├── routes/
│   └── auth.js              # Authentication routes
├── scripts/
├── .env                     # Environment variables
├── index.js                 # Main application file
├── test-db.js              # Database connection test
└── package.json
```

## 🔐 Security Features

- Password hashing with bcryptjs
- HTTP-only session cookies
- Rate limiting
- Helmet security headers
- CORS protection
- Session expiration and cleanup
- Account lockout after failed attempts

## 🛠️ Development

### Database Models

**User Model:**
- Username/email authentication
- Password hashing
- Role-based access (admin, user, moderator)
- Account lockout protection
- Profile information

**Session Model:**
- Token-based sessions
- Automatic expiration
- IP and User-Agent tracking
- Admin session management

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | development | Environment mode |
| `PORT` | 3000 | Server port |
| `MONGODB_URI` | mongodb://localhost:27017 | MongoDB connection string |
| `DB_NAME` | node_project_db | Database name |
| `SESSION_SECRET` | (required) | Session encryption key |
| `BCRYPT_ROUNDS` | 12 | Password hashing rounds |

## 🚨 Troubleshooting

### MongoDB Connection Issues

1. **ECONNREFUSED Error:**
   - Make sure MongoDB is installed and running
   - Check if MongoDB service is started
   - Verify connection string in `.env`

2. **Authentication Failed:**
   - Check MongoDB Atlas credentials
   - Verify IP whitelist settings
   - Ensure correct database name

3. **Permission Errors:**
   - Check MongoDB user permissions
   - Verify read/write access to database

### Common Commands

```bash
# Check if MongoDB is running (Windows)
net start MongoDB

# Start MongoDB service (Windows)
net start MongoDB

# Check MongoDB status (macOS/Linux)
brew services list | grep mongodb
sudo systemctl status mongod
```

## 📚 Technologies Used

- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose ODM
- **Authentication:** bcryptjs, custom session management
- **Security:** Helmet, CORS, Rate limiting
- **Development:** Nodemon, ESLint, Prettier

## 🔗 Useful Links

- [MongoDB Installation Guide](https://docs.mongodb.com/manual/installation/)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- [Mongoose Documentation](https://mongoosejs.com/docs/)
- [Express.js Guide](https://expressjs.com/en/guide/)

---

🎉 **Your MongoDB-powered Node.js application is ready to go!**
