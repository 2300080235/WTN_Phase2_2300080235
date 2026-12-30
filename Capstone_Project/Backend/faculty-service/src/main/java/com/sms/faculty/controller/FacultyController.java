package com.sms.faculty.controller;

import com.sms.common.exception.ApiException;
import com.sms.common.security.UserPrincipal;
import com.sms.faculty.entity.Faculty;
import com.sms.faculty.repository.FacultyRepository;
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
@RequestMapping("/api/faculty")
public class FacultyController {

    private static final Map<String, String> DEPT_NAMES = Map.of(
            "CSE", "Computer Science & Engineering",
            "ECE", "Electronics & Communication Engineering",
            "IT", "Information Technology",
            "ME", "Mechanical Engineering"
    );

    private final FacultyRepository facultyRepository;

    public FacultyController(FacultyRepository facultyRepository) {
        this.facultyRepository = facultyRepository;
    }

    public record FacultyRequest(
            Long userId,
            String employeeId,
            @NotBlank(message = "First name is required") String firstName,
            @NotBlank(message = "Last name is required") String lastName,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email") String email,
            String phone,
            String designation,
            String qualification,
            String specialization,
            @NotBlank(message = "Department code is required") String departmentCode,
            String departmentName,
            String officeLocation,
            LocalDate joiningDate,
            Faculty.Status status
    ) {}

    @GetMapping
    public ResponseEntity<List<Faculty>> list(
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String q) {
        String d = (department != null && !department.isBlank()) ? department.trim() : null;
        String query = (q != null && !q.isBlank()) ? q.trim() : null;
        return ResponseEntity.ok(facultyRepository.search(d, query));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Faculty> getById(@PathVariable Long id) {
        return ResponseEntity.ok(facultyRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Faculty member not found with id " + id)));
    }

    @GetMapping("/by-user/{userId}")
    public ResponseEntity<Faculty> getByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(facultyRepository.findByUserId(userId)
                .orElseThrow(() -> ApiException.notFound("Faculty profile not found for user " + userId)));
    }

    @GetMapping("/by-department/{code}")
    public ResponseEntity<List<Faculty>> byDepartment(@PathVariable String code) {
        return ResponseEntity.ok(facultyRepository.findByDepartmentCodeIgnoreCase(code));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<Faculty> create(@Valid @RequestBody FacultyRequest req,
                                          @AuthenticationPrincipal UserPrincipal principal) {
        if (principal.isFaculty() && !req.email().equalsIgnoreCase(principal.getEmail())) {
            throw ApiException.forbidden("Faculty can only register their own profile.");
        }
        if (facultyRepository.existsByEmailIgnoreCase(req.email())) {
            return ResponseEntity.ok(facultyRepository.findByEmailIgnoreCase(req.email()).orElseThrow());
        }
        String dept = req.departmentCode().trim().toUpperCase();
        String empId = (req.employeeId() != null && !req.employeeId().isBlank())
                ? req.employeeId().trim().toUpperCase()
                : "FAC-" + (101 + facultyRepository.count());

        Faculty f = new Faculty();
        apply(f, req, empId, dept);
        return ResponseEntity.status(HttpStatus.CREATED).body(facultyRepository.save(f));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<Faculty> update(@PathVariable Long id, @Valid @RequestBody FacultyRequest req) {
        Faculty existing = facultyRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Faculty member not found with id " + id));
        String dept = req.departmentCode().trim().toUpperCase();
        String empId = (req.employeeId() != null && !req.employeeId().isBlank())
                ? req.employeeId().trim().toUpperCase()
                : existing.getEmployeeId();
        apply(existing, req, empId, dept);
        return ResponseEntity.ok(facultyRepository.save(existing));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!facultyRepository.existsById(id)) {
            throw ApiException.notFound("Faculty member not found with id " + id);
        }
        facultyRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        List<Faculty> all = facultyRepository.findAll();
        Map<String, Long> byDept = new LinkedHashMap<>();
        for (Faculty f : all) {
            byDept.merge(f.getDepartmentCode(), 1L, Long::sum);
        }
        return ResponseEntity.ok(Map.of(
                "totalFaculty", all.size(),
                "activeFaculty", all.stream().filter(f -> f.getStatus() == Faculty.Status.ACTIVE).count(),
                "byDepartment", byDept
        ));
    }

    private void apply(Faculty f, FacultyRequest req, String empId, String dept) {
        if (req.userId() != null) f.setUserId(req.userId());
        f.setEmployeeId(empId);
        f.setFirstName(req.firstName().trim());
        f.setLastName(req.lastName().trim());
        f.setEmail(req.email().trim().toLowerCase());
        f.setPhone(req.phone());
        f.setDesignation(req.designation() != null && !req.designation().isBlank() ? req.designation().trim() : "Assistant Professor");
        f.setQualification(req.qualification());
        f.setSpecialization(req.specialization());
        f.setDepartmentCode(dept);
        f.setDepartmentName(req.departmentName() != null && !req.departmentName().isBlank()
                ? req.departmentName().trim()
                : DEPT_NAMES.getOrDefault(dept, dept));
        f.setOfficeLocation(req.officeLocation());
        f.setJoiningDate(req.joiningDate() != null ? req.joiningDate() : LocalDate.now());
        if (req.status() != null) f.setStatus(req.status());
    }
}
