package com.webshocket.controller;

import com.webshocket.dto.UserDTO;
import com.webshocket.model.User;
import com.webshocket.repository.UserRepository;
import com.webshocket.service.ChatService;
import com.webshocket.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final ChatService chatService;
    private final UserRepository userRepository;

    @GetMapping("/me")
    public ResponseEntity<UserDTO> getCurrentUser(Principal principal) {
        User user = userService.findByUsername(principal.getName());
        return ResponseEntity.ok(UserDTO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .displayName(user.getDisplayName())
                .online(true)
                .build());
    }

    @GetMapping("/online")
    public ResponseEntity<Set<String>> getOnlineUsers() {
        return ResponseEntity.ok(userService.getOnlineUsers());
    }

    @GetMapping("/online/count")
    public ResponseEntity<Integer> getOnlineCount() {
        return ResponseEntity.ok(userService.getOnlineCount());
    }

    @GetMapping
    public ResponseEntity<List<UserDTO>> getAllUsers(Principal principal) {
        Map<String, Long> unreadCounts = chatService.getUnreadCounts(principal.getName());
        return ResponseEntity.ok(
            userRepository.findAll().stream()
                .map(u -> UserDTO.builder()
                    .id(u.getId())
                    .username(u.getUsername())
                    .displayName(u.getDisplayName())
                    .online(userService.isOnline(u.getUsername()))
                    .unreadCount(unreadCounts.getOrDefault(u.getUsername(), 0L).intValue())
                    .build())
                .toList()
        );
    }
}
