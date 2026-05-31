package com.utp.impulsa.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

@Service
public class KeepAliveScheduler {

    private static final Logger logger = LoggerFactory.getLogger(KeepAliveScheduler.class);
    private final RestTemplate restTemplate = new RestTemplate();

    // Se ejecuta cada 10 minutos (600,000 milisegundos)
    @Scheduled(fixedDelay = 600000)
    public void pingSelf() {
        String url = System.getenv("RENDER_EXTERNAL_URL");
        if (url != null && !url.trim().isEmpty()) {
            try {
                String pingUrl = url.trim();
                if (!pingUrl.endsWith("/")) {
                    pingUrl += "/";
                }
                pingUrl += "api/ping";
                
                logger.info("[KEEP-ALIVE] Ejecutando auto-ping para mantener el servicio activo en Render: {}", pingUrl);
                String response = restTemplate.getForObject(pingUrl, String.class);
                logger.info("[KEEP-ALIVE] Auto-ping exitoso. Respuesta del servidor: {}", response);
            } catch (Exception e) {
                logger.warn("[KEEP-ALIVE] Intento de auto-ping fallido (el servidor podría estar iniciando): {}", e.getMessage());
            }
        } else {
            logger.info("[KEEP-ALIVE] RENDER_EXTERNAL_URL no está configurada. Saltando auto-ping keep-alive.");
        }
    }
}
