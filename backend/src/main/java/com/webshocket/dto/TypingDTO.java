package com.webshocket.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for typing indicator events.
 * Sent to /app/chat.typing and broadcast to /topic/typing.{roomId}
 *
 * Demonstrates real-time transient events — these are NOT persisted.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TypingDTO {
    private Long roomId;
    private String sender;        // Set by server from Principal
    private String displayName;
    private boolean typing;       // true = started typing, false = stopped
}
