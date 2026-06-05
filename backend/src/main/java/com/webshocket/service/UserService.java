package com.webshocket.service;

import com.webshocket.model.User;
import com.webshocket.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class UserService implements UserDetailsService {

    private final UserRepository userRepository;

    private final Map<String, Set<String>> userSessions = new ConcurrentHashMap<>();

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));

        return org.springframework.security.core.userdetails.User.builder()
                .username(user.getUsername())
                .password(user.getPassword())
                .roles("USER")
                .build();
    }

    public User findByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));
    }


    public void markOnline(String username, String sessionId) {
        userSessions.computeIfAbsent(username, key -> ConcurrentHashMap.newKeySet()).add(sessionId);
    }

    public void markOffline(String username, String sessionId) {
        userSessions.computeIfPresent(username, (key, sessions) -> {
            sessions.remove(sessionId);
            return sessions.isEmpty() ? null : sessions;
        });
    }

    public Set<String> getOnlineUsers() {
        return Set.copyOf(userSessions.keySet());
    }

    public boolean isOnline(String username) {
        return userSessions.containsKey(username);
    }

    public int getOnlineCount() {
        return userSessions.size();
    }
}
