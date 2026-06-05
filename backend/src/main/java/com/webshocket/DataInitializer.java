package com.webshocket;

import com.webshocket.model.ChatRoom;
import com.webshocket.repository.ChatRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.List;
/*
What this class does

When application starts:

Spring Boot Start
       │
       ▼
DataInitializer.run()
       │
       ▼
Check DB
       │
       ▼
Create default rooms

Result:

general
tech
random

are automatically inserted.
*/


@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements ApplicationRunner {

    private final ChatRoomRepository chatRoomRepository;

    @Override
    public void run(ApplicationArguments args) {
        if (chatRoomRepository.count() == 0) {
            List<ChatRoom> defaultRooms = List.of(
                    ChatRoom.builder()
                            .name("general")
                            .description("General discussion for everyone")
                            .build(),
                    ChatRoom.builder()
                            .name("tech")
                            .description("Technology, programming and development")
                            .build(),
                    ChatRoom.builder()
                            .name("random")
                            .description("Random topics and fun conversations")
                            .build()
            );
            chatRoomRepository.saveAll(defaultRooms);
            log.info("✅ Seeded {} default chat rooms", defaultRooms.size());
        } else {
            log.info("ℹ️ Chat rooms already exist, skipping seed");
        }
    }
}
