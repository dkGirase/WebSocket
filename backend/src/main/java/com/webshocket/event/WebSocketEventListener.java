package com.webshocket.event;

import com.webshocket.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

/**
 This class is responsible for tracking user online/offline status in your WebSocket chat application.

 Think of it as:

 User Connects
 ↓
 Mark Online
 ↓
 Notify Everyone

 User Disconnects
 ↓
 Mark Offline
 ↓
 Notify Everyone
 Why do we need this class?

 Without it, your application cannot know:

 Who is online?
 Who just connected?
 Who just disconnected?
 How many users are online?

 Flow for CONNECT

 User opens chat:

 Client
 │
 ▼
 CONNECT Frame
 │
 ▼
 WebSocketAuthInterceptor
 │
 ▼
 JWT Valid
 │
 ▼
 Connection Established
 │
 ▼
 SessionConnectedEvent Fired
 │
 ▼
 handleWebSocketConnectListener()
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class WebSocketEventListener {

    private final UserService userService;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Handles WebSocket session connected event.
     * Fires after the STOMP CONNECT handshake is complete.
     */
    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());

        if (accessor.getUser() != null) {
            String username = accessor.getUser().getName();
            userService.markOnline(username, accessor.getSessionId());

            log.info("🟢 User connected: {} (Session: {})", username, accessor.getSessionId());

            // Broadcast updated online users list and count to all connected clients
            messagingTemplate.convertAndSend("/topic/online-users", userService.getOnlineUsers());
            messagingTemplate.convertAndSend("/topic/online-count", userService.getOnlineCount());
        }
    }

    /**
     * Handles WebSocket session disconnected event.
     * Fires when the connection is closed for ANY reason:
     * - Client sends DISCONNECT frame
     * - Browser tab is closed
     * - Network timeout
     * - Server-side disconnect
     */
    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());

        if (accessor.getUser() != null) {
            String username = accessor.getUser().getName();
            userService.markOffline(username, accessor.getSessionId());

            log.info("🔴 User disconnected: {} (Session: {})", username, accessor.getSessionId());

            // Broadcast updated online users list and count
            messagingTemplate.convertAndSend("/topic/online-users", userService.getOnlineUsers());
            messagingTemplate.convertAndSend("/topic/online-count", userService.getOnlineCount());
        }
    }
}
