package com.webshocket.dto;

import com.webshocket.model.MessageType;
import lombok.Data;

/**
 * DTO for incoming WebSocket chat messages (from client to server).
 * Sent by the client to /app/chat.send
 */
@Data
public class ChatMessageRequest {
    private Long roomId;
    private String content;
    private MessageType messageType = MessageType.CHAT;

    // For private messages — target user's username
    private String recipient;
}
