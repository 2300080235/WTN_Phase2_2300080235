package com.sms.auth.config;

import com.sms.auth.entity.User;
import com.sms.auth.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }
        List<User> seedUsers = List.of(
                new User("Dr. Rajesh Verma", "admin@sms.edu", passwordEncoder.encode("Admin@123"), User.Role.ADMIN, "ADMIN"),
                new User("Dr. Ananya Sharma", "dr.sharma@sms.edu", passwordEncoder.encode("Faculty@123"), User.Role.FACULTY, "CSE"),
                new User("Prof. Vikram Patel", "prof.patel@sms.edu", passwordEncoder.encode("Faculty@123"), User.Role.FACULTY, "CSE"),
                new User("Dr. Meenakshi Iyer", "dr.iyer@sms.edu", passwordEncoder.encode("Faculty@123"), User.Role.FACULTY, "ECE"),
                new User("Aarav Kumar", "aarav.kumar@sms.edu", passwordEncoder.encode("Student@123"), User.Role.STUDENT, "CSE"),
                new User("Diya Nair", "diya.nair@sms.edu", passwordEncoder.encode("Student@123"), User.Role.STUDENT, "CSE"),
                new User("Rohan Deshmukh", "rohan.deshmukh@sms.edu", passwordEncoder.encode("Student@123"), User.Role.STUDENT, "ECE"),
                new User("Sneha Reddy", "sneha.reddy@sms.edu", passwordEncoder.encode("Student@123"), User.Role.STUDENT, "IT"),
                new User("Kabir Singh", "kabir.singh@sms.edu", passwordEncoder.encode("Student@123"), User.Role.STUDENT, "CSE"),
                new User("Priya Menon", "priya.menon@sms.edu", passwordEncoder.encode("Student@123"), User.Role.STUDENT, "ME")
        );
        userRepository.saveAll(seedUsers);
    }
}
