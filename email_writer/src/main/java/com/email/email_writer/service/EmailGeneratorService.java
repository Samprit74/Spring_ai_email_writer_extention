package com.email.email_writer.service;

import com.email.email_writer.dto.EmailRequest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.List;
import java.util.Map;

@Service
public class EmailGeneratorService {

    private final WebClient webclient = WebClient.create();

    @Value("${huggingface.api.url}")
    private String hfApiUrl;

    @Value("${huggingface.api.key}")
    private String hfApiKey;

    public String generateEmailReply(EmailRequest emailRequest) {
        String prompt = buildPrompt(emailRequest);

        Map<String, Object> requestBody = Map.of(
                "model", "openai/gpt-oss-120b",
                "messages", List.of(
                        Map.of("role", "user", "content", prompt)
                ),
                "temperature", 1,
                "max_completion_tokens", 500,
                "top_p", 1,
                "stream", false,
                "reasoning_effort", "medium"
        );

        String response = webclient.post()
                .uri(hfApiUrl)
                .header("Authorization", "Bearer " + hfApiKey)
                .header("Content-Type", "application/json")
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(String.class)
                .block();

        return extractReturnContent(response);
    }

    private String extractReturnContent(String response) {
        try {
            ObjectMapper mapper = new ObjectMapper();
            JsonNode rootNode = mapper.readTree(response);
            return rootNode.path("choices")
                    .get(0)
                    .path("message")
                    .path("content")
                    .asText();
        } catch (Exception e) {
            return getFallbackResponse();
        }
    }

    private String buildPrompt(EmailRequest emailRequest) {
        String emailContent = emailRequest.getEmailContent();
        String tone = emailRequest.getTone() != null ? emailRequest.getTone() : "professional";

        if (emailContent.length() > 500) {
            emailContent = emailContent.substring(0, 500) + "...";
        }

        return String.format(
                "Write a %s email reply to: %s\n\n" +
                        "End the email with this signature:\n" +
                        "Samprit Roy\n" +
                        "sampritr160@gmail.com\n" +
                        "+91 7439656008\n\n" +
                        "Reply:",
                tone,
                emailContent
        );
    }

    private String getFallbackResponse() {
        return "Thank you for your email. I will respond shortly.\n\nBest regards,\nSamprit Roy\nsampritr160@gmail.com\n+91 7439656008";
    }
}