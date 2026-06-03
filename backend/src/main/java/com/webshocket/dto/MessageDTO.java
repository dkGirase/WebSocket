package com.webshocket.dto;

import com.webshocket.model.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO for outgoing messages (from server to clients via WebSocket or REST).
 * This is the format broadcast to all subscribers.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MessageDTO {
    private Long id;
    private String content;
    private String senderUsername;
    private String senderDisplayName;
    private Long roomId;
    private String roomName;
    private MessageType messageType;
    private String recipientUsername;
    private LocalDateTime sentAt;
}
