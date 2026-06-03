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
 * ================================================================
 * WebSocket Event Listener — Connection Lifecycle
 * ================================================================
 *
 * Listens to Spring's WebSocket application events:
 *
 * SessionConnectedEvent:
 *   - Fired when a client completes the STOMP CONNECT handshake
 *   - Principal is available here
 *   - Mark user as online
 *
 * SessionDisconnectEvent:
 *   - Fired when a WebSocket session is closed (tab close, network drop, etc.)
 *   - Important: This fires even if the client doesn't send DISCONNECT
 *   - Mark user as offline, broadcast updated user list
 *
 * CONCEPT: Session Management
 * Track which users are currently connected via WebSocket.
 * This is how you implement "online presence" features.
 *
 * NOTE: In a production multi-server setup, you'd use Redis pub/sub
 * or a distributed session store instead of in-memory tracking.
 * ================================================================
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
            userService.markOnline(username);

            log.info("🟢 User connected: {} (Session: {})", username, accessor.getSessionId());

            // Broadcast updated online users list to all connected clients
            messagingTemplate.convertAndSend("/topic/online-users", userService.getOnlineUsers());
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
            userService.markOffline(username);

            log.info("🔴 User disconnected: {} (Session: {})", username, accessor.getSessionId());

            // Broadcast updated online users list
            messagingTemplate.convertAndSend("/topic/online-users", userService.getOnlineUsers());

            // Broadcast disconnect count update for dashboard
            messagingTemplate.convertAndSend(
                    "/topic/online-count",
                    userService.getOnlineCount()
            );
        }
    }
}
