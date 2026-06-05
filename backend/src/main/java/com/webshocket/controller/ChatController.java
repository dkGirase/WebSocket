package com.webshocket.controller;

import com.webshocket.dto.ChatMessageRequest;
import com.webshocket.dto.MessageDTO;
import com.webshocket.dto.TypingDTO;
import com.webshocket.service.ChatService;
import com.webshocket.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
@RequiredArgsConstructor
@Slf4j
public class ChatController {

    private final SimpMessagingTemplate messagingTemplate;
    private final ChatService chatService;
    private final UserService userService;

    @MessageMapping("/chat.send")
    public void sendMessage(@Payload ChatMessageRequest request, Principal principal) {
        log.debug("Message from '{}' to room {}: {}", principal.getName(), request.getRoomId(), request.getContent());

        // Persist the message to PostgreSQL
        MessageDTO message = chatService.saveMessage(request, principal.getName());

        // Broadcast to all subscribers of the room topic
        messagingTemplate.convertAndSend("/topic/room." + request.getRoomId(), message);
    }

    @MessageMapping("/chat.typing")
    public void typing(@Payload TypingDTO typing, Principal principal) {
        // Set the sender from the authenticated Principal (client can't spoof this)
        typing.setSender(principal.getName());

        try {
            var user = userService.findByUsername(principal.getName());
            typing.setDisplayName(user.getDisplayName());
        } catch (Exception ignored) {}

        // Broadcast typing event to the room — NOT saved to DB
        messagingTemplate.convertAndSend("/topic/typing." + typing.getRoomId(), typing);
    }

    @MessageMapping("/chat.join")
    public void joinRoom(@Payload ChatMessageRequest request, Principal principal,
                         SimpMessageHeaderAccessor headerAccessor) {
        log.info("User '{}' joining room {}", principal.getName(), request.getRoomId());

        // Store room info in WebSocket session attributes
        if (headerAccessor.getSessionAttributes() != null) {
            headerAccessor.getSessionAttributes().put("username", principal.getName());
            headerAccessor.getSessionAttributes().put("roomId", request.getRoomId());
        }

        // Create a JOIN system message and broadcast it
        MessageDTO joinMessage = chatService.createJoinMessage(principal.getName(), request.getRoomId());
        messagingTemplate.convertAndSend("/topic/room." + request.getRoomId(), joinMessage);

        // Broadcast updated online users list
        broadcastOnlineUsers();
    }

    @MessageMapping("/chat.private")
    public void privateMessage(@Payload ChatMessageRequest request, Principal principal) {
        log.debug("Private message from '{}' to '{}'", principal.getName(), request.getRecipient());

        // Persist the private message
        MessageDTO message = chatService.savePrivateMessage(request, principal.getName());

        // Send to recipient only (point-to-point)
        messagingTemplate.convertAndSendToUser(
                request.getRecipient(),
                "/queue/private",
                message
        );

        // Also send back to the sender so they see their own message
        messagingTemplate.convertAndSendToUser(
                principal.getName(),
                "/queue/private",
                message
        );
    }

    /**
     * Broadcast current online users to all connected clients.
     */
    private void broadcastOnlineUsers() {
        messagingTemplate.convertAndSend(
                "/topic/online-users",
                userService.getOnlineUsers()
        );
        messagingTemplate.convertAndSend(
                "/topic/online-count",
                userService.getOnlineCount()
        );
    }
}
