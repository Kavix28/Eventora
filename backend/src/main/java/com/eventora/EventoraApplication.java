package com.eventora;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class EventoraApplication {

    public static void main(String[] args) {
        SpringApplication.run(EventoraApplication.class, args);
    }
}
