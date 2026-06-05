package com.webshocket.security;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.Collections;

/*The main purpose of this file is:

To authenticate a WebSocket connection using JWT and attach the authenticated user to the WebSocket session.

Without this file, anyone could connect to your WebSocket server, and Spring would not know who the user is.

Your WebSocketAuthInterceptor is that security guard.

It:

Checks JWT.
Verifies user identity.
Registers the user with the WebSocket session.
Allows or denies the connection.

That's its primary job. The most important line in the entire file is:
*/

@Component
@RequiredArgsConstructor
@Slf4j
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private final JwtUtil jwtUtil;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null) {
            return message;
        }

        // Only process the initial CONNECT frame
        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            log.debug("WebSocket CONNECT received, validating JWT...");

            String authHeader = accessor.getFirstNativeHeader("Authorization");

            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7);

                try {
                    if (jwtUtil.isTokenValid(token)) {
                        String username = jwtUtil.extractUsername(token);

                        // Set the authenticated Principal on the STOMP session
                        // This makes Principal available in @MessageMapping methods
                        UsernamePasswordAuthenticationToken auth =
                                new UsernamePasswordAuthenticationToken(
                                        username,
                                        null,
                                        Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"))
                                );
                        accessor.setUser(auth);
                        log.debug("WebSocket authenticated user: {}", username);
                    } else {
                        log.warn("WebSocket CONNECT with invalid JWT token");
                        throw new IllegalArgumentException("Invalid JWT token");
                    }
                } catch (Exception e) {
                    log.error("WebSocket JWT validation failed: {}", e.getMessage());
                    throw new IllegalArgumentException("JWT authentication failed");
                }
            } else {
                log.warn("WebSocket CONNECT without Authorization header");
                throw new IllegalArgumentException("Authorization header required");
            }
        }

        return message;
    }
}
