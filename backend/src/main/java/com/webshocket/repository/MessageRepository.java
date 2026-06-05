package com.webshocket.repository;

import com.webshocket.model.Message;
import com.webshocket.model.MessageType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    /**
     * Get paginated messages for a specific room (ordered newest first, reversed by client).
     */
    Page<Message> findByRoom_IdAndMessageTypeOrderBySentAtDesc(
            Long roomId,
            MessageType messageType,
            Pageable pageable
    );

    /**
     * Get private messages between two users.
     */
    @Query("""
        SELECT m FROM Message m
        WHERE m.messageType = 'PRIVATE'
          AND ((m.sender.username = :user1 AND m.recipientUsername = :user2)
            OR (m.sender.username = :user2 AND m.recipientUsername = :user1))
        ORDER BY m.sentAt ASC
    """)
    List<Message> findPrivateMessages(
            @Param("user1") String user1,
            @Param("user2") String user2
    );

    /**
     * Count messages per room (for dashboard stats).
     */
    @Query("SELECT COUNT(m) FROM Message m WHERE m.room.id = :roomId AND m.messageType = 'CHAT'")
    long countByRoomId(@Param("roomId") Long roomId);

    @Query("""
        SELECT COUNT(m) FROM Message m
        WHERE m.messageType = 'PRIVATE'
          AND m.recipientUsername = :recipient
          AND m.sender.username = :sender
          AND m.seen = false
    """)
    long countUnreadPrivateMessages(
            @Param("recipient") String recipient,
            @Param("sender") String sender
    );

    @Query("""
        SELECT m.sender.username, COUNT(m) FROM Message m
        WHERE m.messageType = 'PRIVATE'
          AND m.recipientUsername = :recipient
          AND m.seen = false
        GROUP BY m.sender.username
    """)
    List<Object[]> countUnreadBySender(@Param("recipient") String recipient);

    @Modifying
    @Query("UPDATE Message m SET m.seen = true WHERE m.messageType = 'PRIVATE' AND m.recipientUsername = :recipient AND m.sender.username = :sender AND m.seen = false")
    int markPrivateMessagesAsRead(
            @Param("recipient") String recipient,
            @Param("sender") String sender
    );
}
