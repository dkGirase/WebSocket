package com.webshocket.service;

import com.webshocket.dto.ChatMessageRequest;
import com.webshocket.dto.MessageDTO;
import com.webshocket.model.ChatRoom;
import com.webshocket.model.Message;
import com.webshocket.model.MessageType;
import com.webshocket.model.User;
import com.webshocket.repository.ChatRoomRepository;
import com.webshocket.repository.MessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private final MessageRepository messageRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final UserService userService;

    @Transactional
    public MessageDTO saveMessage(ChatMessageRequest request, String senderUsername) {
        User sender = userService.findByUsername(senderUsername);
        ChatRoom room = chatRoomRepository.findById(request.getRoomId())
                .orElseThrow(() -> new RuntimeException("Room not found: " + request.getRoomId()));

        Message message = Message.builder()
                .content(request.getContent())
                .sender(sender)
                .room(room)
                .messageType(MessageType.CHAT)
                .build();

        Message saved = messageRepository.save(message);
        log.debug("Saved message from '{}' in room '{}'", senderUsername, room.getName());

        return toDTO(saved);
    }

    /**
     * Save a PRIVATE message between two users.
     */
    @Transactional
    public MessageDTO savePrivateMessage(ChatMessageRequest request, String senderUsername) {
        User sender = userService.findByUsername(senderUsername);

        Message message = Message.builder()
                .content(request.getContent())
                .sender(sender)
                .messageType(MessageType.PRIVATE)
                .recipientUsername(request.getRecipient())
                .seen(false)
                .build();

        Message saved = messageRepository.save(message);
        return toDTO(saved);
    }

    @Transactional(readOnly = true)
    public long countUnreadPrivateMessages(String recipient, String sender) {
        return messageRepository.countUnreadPrivateMessages(recipient, sender);
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getUnreadCounts(String recipient) {
        Map<String, Long> counts = new HashMap<>();
        messageRepository.countUnreadBySender(recipient)
                .forEach(row -> counts.put((String) row[0], (Long) row[1]));
        return counts;
    }

    @Transactional
    public void markPrivateMessagesAsRead(String recipient, String sender) {
        messageRepository.markPrivateMessagesAsRead(recipient, sender);
    }

    @Transactional
    public MessageDTO createJoinMessage(String username, Long roomId) {
        User user = userService.findByUsername(username);
        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new RuntimeException("Room not found: " + roomId));

        Message message = Message.builder()
                .content(user.getDisplayName() + " joined the room")
                .sender(user)
                .room(room)
                .messageType(MessageType.JOIN)
                .build();

        Message saved = messageRepository.save(message);
        return toDTO(saved);
    }

    @Transactional
    public MessageDTO createLeaveMessage(String username, Long roomId) {
        User user = userService.findByUsername(username);
        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new RuntimeException("Room not found: " + roomId));

        Message message = Message.builder()
                .content(user.getDisplayName() + " left the room")
                .sender(user)
                .room(room)
                .messageType(MessageType.LEAVE)
                .build();

        Message saved = messageRepository.save(message);
        return toDTO(saved);
    }

    @Transactional(readOnly = true)
    public List<MessageDTO> getMessageHistory(Long roomId, int page, int size) {
        Page<Message> messages = messageRepository.findByRoom_IdAndMessageTypeOrderBySentAtDesc(
                roomId, MessageType.CHAT, PageRequest.of(page, size)
        );
        // Reverse to get oldest-first order for chat display
        List<Message> reversed = messages.getContent()
                .stream()
                .sorted((a, b) -> a.getSentAt().compareTo(b.getSentAt()))
                .toList();
        return reversed.stream().map(this::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public List<MessageDTO> getPrivateMessages(String user1, String user2) {
        return messageRepository.findPrivateMessages(user1, user2)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    public MessageDTO toDTO(Message message) {
        return MessageDTO.builder()
                .id(message.getId())
                .content(message.getContent())
                .senderUsername(message.getSender().getUsername())
                .senderDisplayName(message.getSender().getDisplayName())
                .roomId(message.getRoom() != null ? message.getRoom().getId() : null)
                .roomName(message.getRoom() != null ? message.getRoom().getName() : null)
                .messageType(message.getMessageType())
                .recipientUsername(message.getRecipientUsername())
                .sentAt(message.getSentAt())
                .build();
    }
}
