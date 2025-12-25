# API Testing Guide

## Test the API Endpoints

Once the MongoDB connection is established (you need to whitelist your IP in MongoDB Atlas), you can test the endpoints:

### 1. Register a New User

```bash
curl -X POST http://localhost:5001/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

**Expected Response:**
```json
{
  "_id": "user_id_here",
  "name": "John Doe",
  "email": "john@example.com",
  "token": "jwt_token_here",
  "message": "User registered successfully"
}
```

### 2. Login User

```bash
curl -X POST http://localhost:5001/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

**Expected Response:**
```json
{
  "_id": "user_id_here",
  "name": "John Doe",
  "email": "john@example.com",
  "token": "jwt_token_here",
  "message": "Login successful"
}
```

### 3. Get User Profile (Protected Route)

```bash
curl -X GET http://localhost:5001/api/users/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**Expected Response:**
```json
{
  "_id": "user_id_here",
  "name": "John Doe",
  "email": "john@example.com",
  "createdAt": "2025-10-30T..."
}
```

## MongoDB Atlas Setup

Before testing, you need to:

1. Go to MongoDB Atlas Dashboard
2. Navigate to Network Access
3. Add your current IP address to the whitelist
4. Or add `0.0.0.0/0` to allow access from anywhere (not recommended for production)

## Using Postman or Thunder Client

You can also test using GUI tools:

### Register/Login:
- Method: POST
- URL: `http://localhost:5001/api/users/register` or `/login`
- Headers: `Content-Type: application/json`
- Body (raw JSON):
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }
  ```

### Get Profile:
- Method: GET
- URL: `http://localhost:5001/api/users/profile`
- Headers: 
  - `Authorization: Bearer YOUR_JWT_TOKEN`

## Common Error Responses

### 400 Bad Request
```json
{
  "message": "User already exists"
}
```

### 401 Unauthorized
```json
{
  "message": "Invalid email or password"
}
```

### 401 Unauthorized (No Token)
```json
{
  "message": "Not authorized, no token"
}
```
