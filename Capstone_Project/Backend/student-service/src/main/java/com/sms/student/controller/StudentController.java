package com.sms.student.controller;

import com.sms.common.exception.ApiException;
import com.sms.common.security.UserPrincipal;
import com.sms.student.entity.Student;
import com.sms.student.repository.StudentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private static final Map<String, String> DEPT_NAMES = Map.of(
            "CSE", "Computer Science & Engineering",
            "ECE", "Electronics & Communication Engineering",
            "IT", "Information Technology",
            "ME", "Mechanical Engineering",
            "EE", "Electrical Engineering",
            "CE", "Civil Engineering"
    );

    private final StudentRepository studentRepository;

    public StudentController(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    public record StudentRequest(
            Long userId,
            String rollNumber,
            @NotBlank(message = "First name is required") String firstName,
            @NotBlank(message = "Last name is required") String lastName,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email") String email,
            String phone,
            LocalDate dateOfBirth,
            String gender,
            String address,
            String guardianName,
            String guardianPhone,
            @NotBlank(message = "Department code is required") String departmentCode,
            String departmentName,
            Integer semester,
            String batchYear,
            Student.Status status
    ) {}

    @GetMapping
    public ResponseEntity<List<Student>> list(
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String q) {
        String d = (department != null && !department.isBlank()) ? department.trim() : null;
        String query = (q != null && !q.isBlank()) ? q.trim() : null;
        return ResponseEntity.ok(studentRepository.search(d, semester, query));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Student> getById(@PathVariable Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Student not found with id " + id));
        return ResponseEntity.ok(student);
    }

    @GetMapping("/by-user/{userId}")
    public ResponseEntity<Student> getByUserId(@PathVariable Long userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> ApiException.notFound("Student profile not found for user " + userId));
        return ResponseEntity.ok(student);
    }

    @GetMapping("/by-email/{email}")
    public ResponseEntity<Student> getByEmail(@PathVariable String email) {
        Student student = studentRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.notFound("Student profile not found for email " + email));
        return ResponseEntity.ok(student);
    }

    @GetMapping("/me")
    public ResponseEntity<Student> getMyProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return studentRepository.findByUserId(principal.getUserId())
                .or(() -> studentRepository.findByEmailIgnoreCase(principal.getEmail()))
                .map(ResponseEntity::ok)
                .orElseThrow(() -> ApiException.notFound("No student profile linked to your account yet."));
    }

    @PostMapping
    public ResponseEntity<Student> create(@Valid @RequestBody StudentRequest req,
                                          @AuthenticationPrincipal UserPrincipal principal) {
        // Allow Admin/Faculty to create any student, or a newly registered Student to create their own profile
        if (principal.isStudent() && !req.email().equalsIgnoreCase(principal.getEmail())) {
            throw ApiException.forbidden("Students can only create their own profile.");
        }
        if (studentRepository.existsByEmailIgnoreCase(req.email())) {
            return ResponseEntity.ok(studentRepository.findByEmailIgnoreCase(req.email()).orElseThrow());
        }
        String deptCode = req.departmentCode().trim().toUpperCase();
        String roll = (req.rollNumber() != null && !req.rollNumber().isBlank())
                ? req.rollNumber().trim().toUpperCase()
                : deptCode + "2026" + String.format("%03d", studentRepository.count() + 1);
        if (studentRepository.existsByRollNumberIgnoreCase(roll)) {
            roll = roll + "-" + (System.currentTimeMillis() % 1000);
        }

        Student s = new Student();
        applyRequest(s, req, roll, deptCode);
        if (principal.isStudent() && s.getUserId() == null) {
            s.setUserId(principal.getUserId());
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(studentRepository.save(s));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Student> update(@PathVariable Long id,
                                          @Valid @RequestBody StudentRequest req,
                                          @AuthenticationPrincipal UserPrincipal principal) {
        Student existing = studentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Student not found with id " + id));
        if (principal.isStudent()) {
            boolean owns = (existing.getUserId() != null && existing.getUserId().equals(principal.getUserId()))
                    || existing.getEmail().equalsIgnoreCase(principal.getEmail());
            if (!owns) {
                throw ApiException.forbidden("You can only update your own profile.");
            }
            // Students may edit contact/personal info but not roll/status
            existing.setFirstName(req.firstName().trim());
            existing.setLastName(req.lastName().trim());
            existing.setPhone(req.phone());
            existing.setDateOfBirth(req.dateOfBirth());
            existing.setGender(req.gender());
            existing.setAddress(req.address());
            existing.setGuardianName(req.guardianName());
            existing.setGuardianPhone(req.guardianPhone());
            return ResponseEntity.ok(studentRepository.save(existing));
        }

        String deptCode = req.departmentCode().trim().toUpperCase();
        String roll = (req.rollNumber() != null && !req.rollNumber().isBlank())
                ? req.rollNumber().trim().toUpperCase()
                : existing.getRollNumber();
        applyRequest(existing, req, roll, deptCode);
        return ResponseEntity.ok(studentRepository.save(existing));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!studentRepository.existsById(id)) {
            throw ApiException.notFound("Student not found with id " + id);
        }
        studentRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        List<Student> all = studentRepository.findAll();
        Map<String, Long> byDept = new LinkedHashMap<>();
        for (Student s : all) {
            byDept.merge(s.getDepartmentCode(), 1L, Long::sum);
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalStudents", all.size());
        result.put("activeStudents", all.stream().filter(s -> s.getStatus() == Student.Status.ACTIVE).count());
        result.put("byDepartment", byDept);
        return ResponseEntity.ok(result);
    }

    private void applyRequest(Student s, StudentRequest req, String roll, String deptCode) {
        if (req.userId() != null) s.setUserId(req.userId());
        s.setRollNumber(roll);
        s.setFirstName(req.firstName().trim());
        s.setLastName(req.lastName().trim());
        s.setEmail(req.email().trim().toLowerCase());
        s.setPhone(req.phone());
        s.setDateOfBirth(req.dateOfBirth());
        s.setGender(req.gender());
        s.setAddress(req.address());
        s.setGuardianName(req.guardianName());
        s.setGuardianPhone(req.guardianPhone());
        s.setDepartmentCode(deptCode);
        s.setDepartmentName(req.departmentName() != null && !req.departmentName().isBlank()
                ? req.departmentName().trim()
                : DEPT_NAMES.getOrDefault(deptCode, deptCode));
        s.setSemester(req.semester() != null ? req.semester() : 1);
        s.setBatchYear(req.batchYear() != null ? req.batchYear() : "2024-2028");
        if (req.status() != null) s.setStatus(req.status());
    }
}
