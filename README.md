# SatyaChecker Backend

A Node.js backend server with user authentication using Express.js, MongoDB, and JWT.

## Features

- User registration with automatic password hashing
- User login with JWT authentication
- Protected routes with JWT middleware
- MongoDB database integration
- Input validation
- Error handling
- Core fact-checking endpoint with keyword extraction and Python web scraper

## Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables in `.env`:
   - PORT
   - MONGODB_URI
   - JWT_SECRET
   - JWT_EXPIRE

3. Start the server:
```bash
# Development mode with auto-restart
npm run dev

# Production mode
npm start
```

## API Endpoints

### Public Routes

#### Register User
- **POST** `/api/users/register`
- **Body**: 
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }
  ```
- **Response**: User object with JWT token

#### Login User
- **POST** `/api/users/login`
- **Body**: 
  ```json
  {
    "email": "john@example.com",
    "password": "password123"
  }
  ```
- **Response**: User object with JWT token

### Protected Routes

#### Get User Profile
- **GET** `/api/users/profile`
- **Headers**: `Authorization: Bearer <token>`
- **Response**: User profile information

#### Core Fact-Checking
- **POST** `/api/check`
- **Headers**: `Authorization: Bearer <token>`
- **Body**:
  ```json
  {
    "text": "Claim text to verify"
  }
  ```
- **Response**:
  ```json
  {
    "id": "...",
    "verdict": "FALSE | UNKNOWN",
    "classification": "News Story | Factual Statement",
    "keywords": ["..."],
    "articles": [
      { "site": "BoomLive", "url": "https://...", "title": "..." }
    ],
    "contextArticles": [
      { "site": "TheHindu", "url": "https://...", "title": "..." }
    ],
    "knowledgeArticles": [
      { "site": "Wikipedia", "url": "https://...", "title": "..." }
    ],
    "correctiveSource": { "site": "TheHindu", "url": "https://...", "title": "..." },
    "message": "Debunking article(s) found"
  }
  ```

When the claim is marked FALSE, the API performs a targeted corrective search:
- News Story: find the real story on mainstream news (The Hindu, TOI).
- Factual Statement: find the correct fact on authoritative sources (Wikipedia, Britannica, NASA, National Geographic, .edu/.gov). The selected link is returned in `correctiveSource`.

## Project Structure

```
├── config/
│   └── db.js                 # Database connection
├── controllers/
│   └── userController.js     # User controller logic
├── middleware/
│   └── auth.js              # JWT authentication middleware
├── models/
│   └── User.js              # User model with password hashing
├── routes/
│   └── userRoutes.js        # User routes
├── utils/
│   └── generateToken.js     # JWT token generation
├── .env                     # Environment variables
├── .gitignore              # Git ignore file
├── package.json            # Dependencies
└── server.js               # Main server file
```

## Security Features

- Password hashing using bcryptjs
- JWT token-based authentication
- Protected routes requiring valid tokens
- Password field excluded from query results by default
- Input validation for email and password

## Technologies Used

- Node.js
- Express.js
- MongoDB with Mongoose
- JWT (JSON Web Tokens)
- bcryptjs for password hashing
- Python (requests, beautifulsoup4, scikit-learn) for scraping and keyword handling

## Python Scraper Setup

We use a small Python script to scrape BoomLive and AltNews for debunking articles.

Dependencies are installed automatically in a local virtual environment. If needed, reinstall with:

```bash
/home/navgurukul/SatyaChecker/.venv/bin/pip install -r requirements.txt
```

Run scraper manually (optional):

```bash
/home/navgurukul/SatyaChecker/.venv/bin/python python/scraper.py '["keyword1","keyword2"]'
```
