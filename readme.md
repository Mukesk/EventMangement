# Event Management API

A **Node.js + Express + PostgreSQL** API for managing events, users, and registrations.

Features:

- Create users
- Create events
- Register users for events
- Cancel registrations
- List upcoming events
- Get event statistics

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Setup Instructions](#setup-instructions)
3. [Database Setup](#database-setup)
4. [Running the Project](#running-the-project)
5. [API Endpoints](#api-endpoints)
6. [Example Requests & Responses](#example-requests--responses)
7. [Database Diagram](#database-diagram)

---

## Prerequisites

Install the following software:

- **Node.js** (v20+ recommended) – [Download](https://nodejs.org/)
- **PostgreSQL** (v12+ recommended) – [Download](https://www.postgresql.org/)
- **Postman** or **cURL** (optional, for testing API)

---

## Setup Instructions

1. **Clone the repository**:

```bash
git clone https://github.com/yourusername/event-management-api.git
cd event-management-api
```

2. **Install dependencies**:

```bash
npm install
```

3. **Configure environment variables**:

Create a `.env` file in the root folder:

```
DBUSER=your_postgres_username
DBPASSWORD=your_postgres_password
DBHOST=localhost
DBPORT=5432
DBNAME=event_system
PORT=5000
```

> Replace `your_postgres_username` and `your_postgres_password` with your PostgreSQL credentials.

4. **Connect to PostgreSQL**:

```bash
psql -U your_postgres_username
CREATE DATABASE event_system;
```

---

## Database Setup

Run the following SQL commands to create tables:

```sql
-- Users
CREATE TABLE users (
  user_id SERIAL PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Events
CREATE TABLE events (
  event_id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  event_datetime TIMESTAMP NOT NULL,
  location VARCHAR(255) NOT NULL,
  capacity INT CHECK (capacity >= 1 AND capacity <= 1000),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Registrations
CREATE TABLE registrations (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id),
  event_id INT NOT NULL REFERENCES events(event_id),
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, event_id)
);
```

---

## Running the Project

1. Start the server:

```bash
npm start
```

2. Server will run on **http://localhost:5000**

3. Health check:

```
GET http://localhost:5000/
Response: "Event Management API is running."
```

---

## API Endpoints

| Method | URL | Description | Request Body |
|--------|-----|-------------|--------------|
| POST | /api/users | Create a new user | `{ "username": "barry", "email": "barry@example.com" }` |
| POST | /api/events | Create a new event | `{ "title":"AI Workshop","capacity":100,"location":"Bangalore","event_datetime":"2025-11-01T10:00:00.000Z" }` |
| POST | /api/registrations | Register user for an event | `{ "user_id": 1, "event_id": 2 }` |
| DELETE | /api/registrations | Cancel a registration | `{ "user_id": 1, "event_id": 2 }` |
| GET | /api/events/upcoming | List all upcoming events | None |
| GET | /api/events/:event_id/stats | Event statistics | None |

---

## Example Requests & Responses

### 1️⃣ Create User

**Request:**

```json
POST /api/users
{
  "username": "barry",
  "email": "barry@example.com"
}
```

**Response:**

```json
{
  "message": "User created successfully",
  "user": {
    "user_id": 1,
    "username": "barry",
    "email": "barry@example.com",
    "created_at": "2025-10-16T08:00:00.000Z"
  }
}
```

---

### 2️⃣ Create Event

**Request:**

```json
POST /api/events
{
  "title": "AI Workshop",
  "capacity": 100,
  "location": "Bangalore",
  "event_datetime": "2025-11-01T10:00:00.000Z"
}
```

**Response:**

```json
{
  "message": "Event created successfully",
  "event": {
    "event_id": 2,
    "title": "AI Workshop",
    "capacity": 100,
    "location": "Bangalore",
    "event_datetime": "2025-11-01T10:00:00.000Z",
    "created_at": "2025-10-16T08:10:00.000Z"
  }
}
```

---

### 3️⃣ Register User for Event

**Request:**

```json
POST /api/registrations
{
  "user_id": 1,
  "event_id": 2
}
```

**Response (Success):**

```json
{
  "message": "User registered successfully",
  "registration": {
    "id": 5,
    "user_id": 1,
    "event_id": 2,
    "registered_at": "2025-10-16T08:30:00.000Z"
  }
}
```

**Error (Duplicate registration):**

```json
{ "error": "User already registered" }
```

**Error (Event full):**

```json
{ "error": "Event is full" }
```

**Error (Past event):**

```json
{ "error": "Cannot register for past events" }
```

---

### 4️⃣ Cancel Registration

**Request:**

```json
DELETE /api/registrations
{
  "user_id": 1,
  "event_id": 2
}
```

**Response:**

```json
{
  "message": "Registration cancelled successfully",
  "cancelled_registration": {
    "id": 5,
    "user_id": 1,
    "event_id": 2,
    "registered_at": "2025-10-16T08:30:00.000Z"
  }
}
```

---

### 5️⃣ List Upcoming Events

**Request:**

```http
GET /api/events/upcoming
```

**Response:**

```json
[
  {
    "event_id": 2,
    "title": "AI Workshop",
    "event_datetime": "2025-11-01T10:00:00.000Z",
    "location": "Bangalore",
    "capacity": 100,
    "created_at": "2025-10-16T08:10:00.000Z",
    "registered_users": [
      { "user_id": 1, "registered_at": "2025-10-16T08:30:00.000Z" }
    ]
  }
]
```

---

### 6️⃣ Event Stats

**Request:**

```http
GET /api/events/2/stats
```

**Response:**

```json
{
  "event_id": 2,
  "title": "AI Workshop",
  "total_registrations": 1,
  "remaining_capacity": 99,
  "percentage_capacity_used": "1.00%"
}
```

---

## Database Diagram (Graphical Version)

```text
+-----------------+          +------------------+          +--------------------+
|      users      |          |      events      |          |   registrations    |
+-----------------+          +------------------+          +--------------------+
| user_id (PK)    |◄─────────|                  |          | id (PK)            |
| username        |          | event_id (PK)    |─────────►| user_id (FK)       |
| email           |          | title            |          | event_id (FK)      |
| created_at      |          | event_datetime   |          | registered_at      |
+-----------------+          | location         |          +--------------------+
                             | capacity         |          
                             | created_at       |          
                             +------------------+          
```

- **users** → stores all users
- **events** → stores all events
- **registrations** → tracks which user registered for which event
- One-to-many relationships between events & registrations and users & registrations

