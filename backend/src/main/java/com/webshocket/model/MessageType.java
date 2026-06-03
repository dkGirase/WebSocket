package com.webshocket.model;

/**
 * MessageType enum — defines the type of a chat message.
 *
 * CHAT    → Regular user message
 * JOIN    → System notification when user joins a room
 * LEAVE   → System notification when user leaves a room
 * TYPING  → Typing indicator (not persisted)
 * PRIVATE → Private/direct message between two users
 */
public enum MessageType {
    CHAT,
    JOIN,
    LEAVE,
    TYPING,
    PRIVATE
}
