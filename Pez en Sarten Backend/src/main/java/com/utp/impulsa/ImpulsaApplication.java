package com.utp.impulsa;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ImpulsaApplication {

	public static void main(String[] args) {
		SpringApplication.run(ImpulsaApplication.class, args);
	}

}
