# Movie Streaming Website - README

## Project Overview

Build a movie streaming and downloading website with:

- User interface to stream and download movies
- Admin panel for uploading movies
- Google OAuth login

## Backend Tasks

- [x] Create package.json with Express, PostgreSQL, multer, passport
- [x] Create database schema (movies table, users table)
- [x] Setup Express server with routes
- [x] Create movie controller (CRUD operations)
- [x] Create auth controller with Google OAuth
- [x] Create file upload handler for movie files
- [x] Create streaming/download endpoints
- [x] Create Docker configuration

## Frontend Tasks

- [x] Create React + Vite project structure
- [x] Setup routing with react-router-dom
- [x] Create Login page with Google OAuth button
- [x] Create Home page with movie grid
- [x] Create Movie player page with streaming
- [x] Create Download functionality
- [x] Create Admin dashboard for uploading movies
- [x] Create Navbar and Footer components
- [x] Style the application
- [x] Create Docker configuration

## Database Schema

- users: id, google_id, email, name, avatar, is_admin, created_at
- movies: id, title, description, thumbnail, video_url, duration, genre, created_at

## Authentication Flow

1. User clicks "Login with Google"
2. Redirect to Google OAuth
3. Callback creates/updates user in database
4. Session created with user info
5. Redirect to home page

## Admin Flow

1. Admin logs in via Google
2. Navigate to /admin
3. Upload movie file, thumbnail, metadata
4. Movie saved to database and file system
5. Available for all users
