package com.webshocket.controller;

import com.webshocket.dto.MessageDTO;
import com.webshocket.model.ChatRoom;
import com.webshocket.repository.ChatRoomRepository;
import com.webshocket.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class MessageRestController {

    private final ChatService chatService;
    private final ChatRoomRepository chatRoomRepository;

    @GetMapping("/rooms")
    public ResponseEntity<List<ChatRoom>> getRooms() {
        return ResponseEntity.ok(chatRoomRepository.findAll());
    }


    @GetMapping("/rooms/{roomId}/messages")
    public ResponseEntity<List<MessageDTO>> getMessages(
            @PathVariable Long roomId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return ResponseEntity.ok(chatService.getMessageHistory(roomId, page, size));
    }

    @GetMapping("/messages/private/{otherUser}")
    public ResponseEntity<List<MessageDTO>> getPrivateMessages(
            @PathVariable String otherUser,
            java.security.Principal principal
    ) {
        List<MessageDTO> messages = chatService.getPrivateMessages(principal.getName(), otherUser);
        chatService.markPrivateMessagesAsRead(principal.getName(), otherUser);
        return ResponseEntity.ok(messages);
    }
}
