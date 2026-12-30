package com.sms.auth.service;

import com.sms.auth.dto.AuthDtos.*;
import com.sms.auth.entity.User;
import com.sms.auth.repository.UserRepository;
import com.sms.common.exception.ApiException;
import com.sms.common.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final RestClient restClient;
    private final String studentServiceUrl;
    private final String facultyServiceUrl;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider,
                       @Value("${services.student-url:http://localhost:8082}") String studentServiceUrl,
                       @Value("${services.faculty-url:http://localhost:8083}") String facultyServiceUrl) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.restClient = RestClient.create();
        this.studentServiceUrl = studentServiceUrl;
        this.facultyServiceUrl = facultyServiceUrl;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw ApiException.conflict("An account with this email already exists.");
        }
        User.Role role = req.role() != null ? req.role() : User.Role.STUDENT;
        // Restrict self-registration to STUDENT or FACULTY
        if (role == User.Role.ADMIN) {
            role = User.Role.STUDENT;
        }
        String dept = (req.departmentCode() != null && !req.departmentCode().isBlank())
                ? req.departmentCode().trim().toUpperCase()
                : "CSE";

        User user = new User(
                req.fullName().trim(),
                req.email().trim().toLowerCase(),
                passwordEncoder.encode(req.password()),
                role,
                dept
        );
        user = userRepository.save(user);

        String token = jwtTokenProvider.generateToken(user.getId(), user.getEmail(), user.getFullName(), user.getRole().name());

        // Best-effort profile sync to StudentService or FacultyService
        syncProfile(user, token, req.semester(), req.phone());

        return new AuthResponse(token, "Bearer", jwtTokenProvider.getExpirationMs(), UserDto.from(user));
    }

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));

        if (!user.isActive()) {
            throw ApiException.forbidden("This account has been deactivated.");
        }
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password.");
        }

        String token = jwtTokenProvider.generateToken(user.getId(), user.getEmail(), user.getFullName(), user.getRole().name());
        return new AuthResponse(token, "Bearer", jwtTokenProvider.getExpirationMs(), UserDto.from(user));
    }

    public UserDto getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        return UserDto.from(user);
    }

    public List<UserDto> listUsers() {
        return userRepository.findAll().stream().map(UserDto::from).toList();
    }

    private void syncProfile(User user, String token, Integer semester, String phone) {
        String[] parts = user.getFullName().split("\\s+", 2);
        String firstName = parts[0];
        String lastName = parts.length > 1 ? parts[1] : "";
        String dept = user.getDepartmentCode() != null ? user.getDepartmentCode() : "CSE";

        try {
            if (user.getRole() == User.Role.STUDENT) {
                Map<String, Object> body = new LinkedHashMap<>();
                body.put("userId", user.getId());
                body.put("rollNumber", dept + "2026" + String.format("%03d", user.getId() % 1000));
                body.put("firstName", firstName);
                body.put("lastName", lastName.isBlank() ? "Student" : lastName);
                body.put("email", user.getEmail());
                body.put("phone", phone != null ? phone : "");
                body.put("departmentCode", dept);
                body.put("semester", semester != null ? semester : 1);
                body.put("batchYear", "2026-2030");

                restClient.post()
                        .uri(studentServiceUrl + "/api/students")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .toBodilessEntity();
            } else if (user.getRole() == User.Role.FACULTY) {
                Map<String, Object> body = new LinkedHashMap<>();
                body.put("userId", user.getId());
                body.put("employeeId", "FAC-" + (200 + user.getId()));
                body.put("firstName", firstName);
                body.put("lastName", lastName.isBlank() ? "Faculty" : lastName);
                body.put("email", user.getEmail());
                body.put("phone", phone != null ? phone : "");
                body.put("departmentCode", dept);
                body.put("designation", "Assistant Professor");
                body.put("qualification", "M.Tech");

                restClient.post()
                        .uri(facultyServiceUrl + "/api/faculty")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .toBodilessEntity();
            }
        } catch (Exception ex) {
            log.warn("Could not auto-sync profile for {} ({}): {}", user.getEmail(), user.getRole(), ex.getMessage());
        }
    }
}
