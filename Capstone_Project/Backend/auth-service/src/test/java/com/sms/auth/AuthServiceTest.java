package com.sms.auth;

import com.sms.auth.dto.AuthDtos.LoginRequest;
import com.sms.auth.dto.AuthDtos.RegisterRequest;
import com.sms.auth.entity.User;
import com.sms.auth.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("h2")
class AuthServiceTest {

    @Autowired
    private AuthService authService;

    @Test
    void seedAdminCanLoginAndNewStudentCanRegister() {
        var adminResp = authService.login(new LoginRequest("admin@sms.edu", "Admin@123"));
        assertThat(adminResp.token()).isNotBlank();
        assertThat(adminResp.user().role()).isEqualTo("ADMIN");

        var regResp = authService.register(new RegisterRequest(
                "Test Student", "test.student@sms.edu", "Secret@123", User.Role.STUDENT, "CSE", 1, "9876543210"
        ));
        assertThat(regResp.token()).isNotBlank();
        assertThat(regResp.user().email()).isEqualTo("test.student@sms.edu");
        assertThat(regResp.user().role()).isEqualTo("STUDENT");
    }
}
