package com.webshocket.security;

import com.webshocket.service.UserService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * JWT Authentication Filter for REST requests.
 *
 * How it works:
 * 1. Extract the JWT from the Authorization: Bearer <token> header
 * 2. Validate the token using JwtUtil
 * 3. Load the user from the database
 * 4. Set the authentication in the SecurityContext
 *
 * This filter runs ONCE per request (OncePerRequestFilter).
 * For WebSocket, authentication is handled by WebSocketAuthInterceptor instead.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthFilter extends OncePerRequestFilter {
    /*Main Purpose

Authenticate every REST API request using JWT and tell Spring Security who the current user is.

Without this filter:

GET /api/messages
Authorization: Bearer eyJhb...

Spring receives the request but does not know who the user is.

This filter extracts the JWT, validates it, loads the user, and stores authentication information in Spring Security's context.

Request Arrives
      │
      ▼
Read Authorization Header
      │
      ▼
Extract JWT
      │
      ▼
Validate JWT
      │
      ▼
Load User
      │
      ▼
Create Authentication Object
      │
      ▼
Store in SecurityContext
      │
      ▼
Controller Executes
*/

    private final JwtUtil jwtUtil;
    private final UserService userService;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        final String authHeader = request.getHeader("Authorization");

        // If no Authorization header or not Bearer token, skip this filter
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        // Extract token (remove "Bearer " prefix)
        final String jwt = authHeader.substring(7);

        try {
            final String username = jwtUtil.extractUsername(jwt);

            // Only authenticate if username found and not already authenticated
            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                UserDetails userDetails = userService.loadUserByUsername(username);

                if (jwtUtil.isTokenValid(jwt)) {
                    UsernamePasswordAuthenticationToken authToken =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities()
                            );
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                    // Set auth in SecurityContext — marks this request as authenticated
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                    log.debug("Authenticated user '{}' via JWT", username);
                }
            }
        } catch (Exception e) {
            log.warn("JWT authentication failed: {}", e.getMessage());
        }

        filterChain.doFilter(request, response);
    }
}
