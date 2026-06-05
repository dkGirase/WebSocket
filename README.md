# WebShocket

Full-stack chat application with Spring Boot backend and React/Vite frontend using WebSocket + STOMP.

## Project Overview

This repository contains a real-time chat application with:

- Spring Boot backend serving REST APIs and WebSocket endpoints
- PostgreSQL persistence for users, rooms, and private messages
- JWT authentication for protected API and WebSocket access
- WebSocket presence tracking for online/offline user status
- Public chat rooms with live messaging and typing indicators
- Private direct messaging with real-time delivery and unread message counts
- React frontend using Vite, STOMP.js, SockJS, and Axios

## Architecture

- `backend/`
  - Spring Boot application
  - WebSocket configured with STOMP endpoint `/ws`
  - Authentication with JWT for HTTP and WebSocket connections
  - `UserService` maintains presence using session-aware tracking
  - `ChatController` handles room messages, typing broadcasts, join events, and private messaging
  - `MessageRepository` stores room and private messages in PostgreSQL

- `frontend/`
  - React app built with Vite
  - `useWebSocket` hook manages a shared STOMP connection
  - `WebSocketContext` keeps one persistent websocket session across pages
  - Chat UI includes channels, direct message sidebar, online user list, typing indicator, and unread DMs

## Features

- JWT login/register flow
- WebSocket authentication for secure real-time communication
- Online/offline presence broadcast to all connected users
- Public channels with live messages and typing indicators
- Private direct messages delivered instantly via `/user/queue/private`
- Unread private message count badges for DM contacts
- Dashboard page with live online user count

## Requirements

- Java 17
- Maven
- Node.js 18+ / npm
- PostgreSQL

## Backend Setup

1. Copy the example env file and set your values:
   ```bash
   cp .env.example .env
   ```
2. Configure PostgreSQL database and JWT secret in `backend/src/main/resources/application.properties` or via environment variables:
   ```properties
   spring.datasource.url=${SPRING_DATASOURCE_URL:jdbc:postgresql://localhost:5432/webshocket}
   spring.datasource.username=${SPRING_DATASOURCE_USERNAME:postgres}
   spring.datasource.password=${SPRING_DATASOURCE_PASSWORD:root}
   jwt.secret=${JWT_SECRET:d2Vic2hvY2tldC1zZWNyZXQta2V5LWZvci1qd3QtdG9rZW4tMjU2Yml0cw==}
   ```

3. Set the environment variables for local runs or use a tool to load `.env` values into your shell.
2. Start the backend:
   ```bash
   cd backend
   mvn spring-boot:run
   ```

The backend listens on `http://localhost:8080`.

## Frontend Setup

1. Create a local frontend env file:
   ```bash
   cp frontend/.env.example frontend/.env
   ```
2. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
3. Start development server:
   ```bash
   npm run dev
   ```

The frontend uses `VITE_API_BASE_URL` and `VITE_WS_URL` if available.

The frontend runs on Vite and proxies API/WebSocket calls to the backend.

## Useful Commands

- Backend compile: `cd backend && mvn -DskipTests compile`
- Backend run: `cd backend && mvn spring-boot:run`
- Frontend dev: `cd frontend && npm run dev`
- Frontend build: `cd frontend && npm run build`

## WebSocket Endpoints

- STOMP endpoint: `/ws`
- Application destination prefix: `/app`
- Broadcast topics:
  - `/topic/online-users`
  - `/topic/online-count`
  - `/topic/room.{roomId}`
  - `/topic/typing.{roomId}`
- User destination prefix: `/user`
- Private queue:
  - `/user/queue/private`

## Notes

- The frontend sends JWT in STOMP `Authorization: Bearer <token>` header.
- Online presence is tracked per session so multiple browser tabs do not incorrectly mark a user offline.
- Private messages are persisted and unread counts are calculated from the backend.

## File Structure

- `backend/src/main/java/com/webshocket/`
  - `config/` WebSocket and security config
  - `controller/` REST and WebSocket controllers
  - `dto/` request/response objects
  - `event/` WebSocket connect/disconnect listeners
  - `model/` JPA entities
  - `repository/` data access
  - `security/` JWT and WebSocket auth
  - `service/` business logic
- `frontend/src/`
  - `api/axios.js` Axios setup with JWT
  - `components/` UI pieces
  - `context/` auth and websocket providers
  - `hooks/` WebSocket hook
  - `pages/` Chat, Dashboard, Login, Register
  - `utils/wsClient.js` STOMP client factory

## License

This project is provided as-is for development and learning purposes.
