package com.sicheng.baseproj.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Knife4j / OpenAPI configuration.
 */
@Configuration
public class OpenApiConfig {

    /**
     * Defines the global OpenAPI document metadata used by Knife4j.
     *
     * @return fully populated {@link OpenAPI} instance
     */
    @Bean
    public OpenAPI baseProjOpenAPI() {
        return new OpenAPI().info(new Info()
                .title("BaseProj API")
                .description("RESTful APIs for BaseProj application")
                .version("v1.0.0")
                .contact(new Contact()
                        .name("BaseProj Team")
                        .email("support@example.com")));
    }


    @Bean
    public GroupedOpenApi userApi() {
        return GroupedOpenApi.builder()
                .group("user")
                .packagesToScan("com.sicheng.baseproj.controller")
                .build();
    }
}
