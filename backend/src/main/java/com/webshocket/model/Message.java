package com.webshocket.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Message entity — persists all chat messages to PostgreSQL.
 *
 * Each message has:
 * - content: the actual text
 * - sender: the User who sent it
 * - room: the ChatRoom it belongs to (null for private messages)
 * - messageType: CHAT, JOIN, LEAVE, or PRIVATE
 * - sentAt: timestamp
 */
@Entity
@Table(name = "messages")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Message {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "room_id")
    private ChatRoom room;

    @Enumerated(EnumType.STRING)
    @Column(name = "message_type", nullable = false)
    @Builder.Default
    private MessageType messageType = MessageType.CHAT;

    // For private messages: stores the recipient's username
    @Column(name = "recipient_username")
    private String recipientUsername;

    @Column(nullable = false, columnDefinition = "boolean default false")
    @Builder.Default
    private boolean seen = false;

    @Column(name = "sent_at", updatable = false)
    private LocalDateTime sentAt;

    @PrePersist
    protected void onCreate() {
        sentAt = LocalDateTime.now();
    }
}
