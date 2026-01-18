# LuxeManage - Premium Hotel Management System

A modern, real-time hotel management application built with Node.js, Express, Socket.io, and MySQL.

## Features
- **Real-time Notifications**: Get instant updates on bookings via Socket.io.
- **Modern Dashboard**: High-end glassmorphism design.
- **Room Management**: Track availability and maintenance.
- **Booking System**: Streamlined reservation flow.
- **MySQL Backend**: Robust data storage for all hotel operations.

## Setup Instructions

### 1. Database Setup
1. Ensure you have **MySQL** installed and running.
2. Open your MySQL client (e.g., MySQL Workbench, phpMyAdmin, or terminal).
3. Import the `schema.sql` file:
   ```sql
   SOURCE schema.sql;
   ```
   *Or copy and paste the contents of `schema.sql` into your SQL console.*

### 2. Configuration
1. Open the `.env` file.
2. Update the `DB_USER` and `DB_PASSWORD` with your MySQL credentials.
3. Ensure `DB_NAME` matches the database created in `schema.sql` (default is `hotel_db`).

### 3. Installation
The dependencies are already installed. If you need to reinstall:
```bash
npm install
```

### 4. Running the App
Start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## Technologies Used
- **Backend**: Node.js, Express.js
- **Database**: MySQL (mysql2)
- **Real-time**: Socket.io
- **Frontend**: EJS, Vanilla CSS (Glassmorphism), Font Awesome
