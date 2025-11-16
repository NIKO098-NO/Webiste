# Dynamic ERLC Database Website

A comprehensive user, weapon, and vehicle management system for Emergency Response: Liberty County (ERLC) roleplay servers.

## Features

- **User Management**: Complete roster system with rank hierarchy and permissions
- **Asset Tracking**: Weapons and vehicles inventory with assignment history
- **Role-Based Access Control**: 5 permission levels (Director → Cadet)
- **Audit Logging**: Complete activity tracking for accountability
- **Security**: bcrypt password hashing, session management, CSRF protection
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: JSON files (easily upgradeable to MongoDB/PostgreSQL)
- **Authentication**: express-session + bcrypt
- **Security**: Helmet, rate limiting, input validation

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Webiste
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env and set your SESSION_SECRET
   ```

4. **Start the server**
   ```bash
   # Development mode (with auto-reload)
   npm run dev
   
   # Production mode
   npm start
   ```

5. **Access the application**
   ```
   Open your browser to: http://localhost:3000
   ```

## Default Accounts

Two Director accounts are pre-configured:

- **Callsign**: `X-00A` | **Password**: `Director123!` | **Name**: Gramps
- **Callsign**: `X-00B` | **Password**: `Director123!` | **Name**: Zach

⚠️ **IMPORTANT**: Change these passwords immediately after first login!

## Permission Levels

| Rank | Permissions |
|------|-------------|
| **Director** | Full access: manage users, assets, view logs, deploy changes |
| **Commander/Lieutenant** | Assign assets, approve issues, view roster |
| **Sergeant** | Update status, submit condition reports |
| **Corporal/Officer** | View roster, request assets |
| **Cadet** | View-only access |

## API Endpoints

### Authentication
- `POST /api/login` - User login
- `POST /api/logout` - User logout
- `POST /api/change-password` - Change password

### Users
- `GET /api/users` - Get all users (roster)
- `POST /api/users` - Create new user (requires manage_users)
- `PUT /api/users/:callsign` - Update user (requires manage_users)
- `DELETE /api/users/:callsign` - Delete user (requires manage_users)

### Weapons
- `GET /api/weapons` - Get all weapons
- `POST /api/weapons` - Add weapon (requires manage_assets)
- `PUT /api/weapons/:id` - Update weapon (requires manage_assets)
- `DELETE /api/weapons/:id` - Delete weapon (requires manage_assets)

### Vehicles
- `GET /api/vehicles` - Get all vehicles
- `POST /api/vehicles` - Add vehicle (requires manage_assets)
- `PUT /api/vehicles/:unit` - Update vehicle (requires manage_assets)
- `DELETE /api/vehicles/:unit` - Delete vehicle (requires manage_assets)

### Logs
- `GET /api/logs` - Get audit logs (requires view_logs)

## Project Structure

```
/Webiste
├── server.js                 # Main application entry point
├── package.json             # Dependencies and scripts
├── .env.example             # Environment variables template
├── /backend
│   ├── /config
│   │   ├── database.js      # JSON file operations
│   │   └── permissions.js   # Permission definitions
│   ├── /middleware
│   │   ├── auth.js          # Authentication middleware
│   │   ├── validation.js    # Input validation
│   │   └── rateLimiter.js   # Rate limiting
│   ├── /routes
│   │   ├── auth.js          # Auth endpoints
│   │   ├── users.js         # User management
│   │   ├── weapons.js       # Weapon management
│   │   ├── vehicles.js      # Vehicle management
│   │   └── logs.js          # Audit logs
│   └── /utils
│       ├── logger.js        # Audit logger
│       └── passwordUtils.js # Password utilities
├── /data
│   ├── users.json           # User accounts
│   ├── weapons.json         # Weapons inventory
│   ├── vehicles.json        # Vehicle fleet
│   └── logs.json            # Audit trail
└── /public
    ├── index.html           # Login page
    ├── main.html            # Dashboard
    ├── roster.html          # Member roster
    ├── weapons.html         # Weapons page
    ├── vehicles.html        # Vehicles page
    ├── admin.html           # Admin panel
    ├── /css
    │   ├── styles.css       # Global styles
    │   └── components.css   # UI components
    └── /js
        ├── auth.js          # Authentication logic
        ├── api.js           # API wrapper
        ├── roster.js        # Roster page logic
        ├── weapons.js       # Weapons page logic
        ├── vehicles.js      # Vehicles page logic
        ├── admin.js         # Admin panel logic
        └── utils.js         # Utility functions
```

## Security Features

- **Password Hashing**: bcrypt with cost factor 12
- **Session Management**: Secure, HTTP-only cookies
- **Rate Limiting**: Prevents brute force attacks (5 attempts per 15 min)
- **Input Validation**: All inputs sanitized and validated
- **CSRF Protection**: Token-based protection for state-changing operations
- **Audit Logging**: All critical actions logged with timestamp and actor

## Deployment

### Render.com
1. Create new Web Service
2. Connect your repository
3. Set environment variables in Render dashboard
4. Deploy!

### Replit
1. Import repository
2. Add secrets (environment variables)
3. Run the application

### Heroku
```bash
heroku create your-app-name
heroku config:set SESSION_SECRET=your-secret-key
git push heroku main
```

### VPS/Docker
```bash
# Build Docker image
docker build -t erlc-database .

# Run container
docker run -p 3000:3000 -e SESSION_SECRET=your-secret erlc-database
```

## Upgrading to MongoDB

To migrate from JSON to MongoDB:

1. Install MongoDB driver: `npm install mongodb`
2. Update `backend/config/database.js` to use MongoDB operations
3. Run migration script to import JSON data
4. Update connection string in `.env`

## Support & Contributing

For issues, feature requests, or contributions, please open an issue or pull request.

## License

MIT License - See LICENSE file for details

---

**Built for ERLC roleplay communities** 🚔🚑🚒
