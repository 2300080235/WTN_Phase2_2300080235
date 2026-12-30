package com.sms.auth.dto;

import com.sms.auth.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            String fullName,
            @NotBlank(message = "Email is required")
            @Email(message = "Please provide a valid email address")
            String email,
            @NotBlank(message = "Password is required")
            @Size(min = 6, message = "Password must be at least 6 characters")
            String password,
            User.Role role,
            String departmentCode,
            Integer semester,
            String phone
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Please provide a valid email address")
            String email,
            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record UserDto(
            Long id,
            String fullName,
            String email,
            String role,
            String departmentCode,
            boolean active,
            Instant createdAt
    ) {
        public static UserDto from(User user) {
            return new UserDto(
                    user.getId(),
                    user.getFullName(),
                    user.getEmail(),
                    user.getRole().name(),
                    user.getDepartmentCode(),
                    user.isActive(),
                    user.getCreatedAt()
            );
        }
    }

    public record AuthResponse(
            String token,
            String tokenType,
            long expiresIn,
            UserDto user
    ) {}
}
