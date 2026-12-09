# DormDesk: No Paper, No Queue

Smart Hostel Management System built with the MERN stack
(MongoDB, Express, React, Node).

## Roles

- **Hostel Admin**: signs up with official college email
- **Mess Admin**: signs up with official college email
- **Student**: no sign-up; ID and password are issued by the hostel admin

## Run locally

### 1. Backend

```bash
cd server
npm install
cp .env.example .env     # then open .env and fill in MONGO_URI and JWT_SECRET
npm run dev
```

### 2. Frontend (new terminal)

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173

### 3. (Optional) Create a test student

```bash
cd server
npm run seed             # ID: STU001  Password: the DEFAULT_STUDENT_PASSWORD

```
