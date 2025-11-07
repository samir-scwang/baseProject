package com.sicheng.baseproj;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@MapperScan("com.sicheng.baseproj.mapper")
public class BaseProjApplication {
    public static void main(String[] args) {
        SpringApplication.run(BaseProjApplication.class, args);
    }

}
