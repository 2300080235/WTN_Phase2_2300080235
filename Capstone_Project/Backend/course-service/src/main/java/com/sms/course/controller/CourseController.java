package com.sms.course.controller;

import com.sms.common.exception.ApiException;
import com.sms.course.entity.Course;
import com.sms.course.repository.CourseRepository;
import com.sms.course.repository.DepartmentRepository;
import com.sms.course.repository.EnrollmentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private final CourseRepository courseRepo;
    private final DepartmentRepository deptRepo;
    private final EnrollmentRepository enrollmentRepo;

    public CourseController(CourseRepository courseRepo,
                            DepartmentRepository deptRepo,
                            EnrollmentRepository enrollmentRepo) {
        this.courseRepo = courseRepo;
        this.deptRepo = deptRepo;
        this.enrollmentRepo = enrollmentRepo;
    }

    public record CourseRequest(
            @NotBlank(message = "Course code is required") String code,
            @NotBlank(message = "Course title is required") String title,
            String description,
            @NotBlank(message = "Department code is required") String departmentCode,
            @NotNull(message = "Semester is required") Integer semester,
            @NotNull(message = "Credits are required") Integer credits,
            Long facultyId,
            String facultyName,
            Integer maxCapacity,
            String schedule,
            Course.Status status
    ) {}

    @GetMapping
    public ResponseEntity<List<Course>> list(
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String q) {
        String d = (department != null && !department.isBlank()) ? department.trim() : null;
        String query = (q != null && !q.isBlank()) ? q.trim() : null;
        return ResponseEntity.ok(courseRepo.search(d, semester, query));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Course> getById(@PathVariable Long id) {
        return ResponseEntity.ok(courseRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Course not found with id " + id)));
    }

    @GetMapping("/by-faculty/{facultyId}")
    public ResponseEntity<List<Course>> byFaculty(@PathVariable Long facultyId) {
        return ResponseEntity.ok(courseRepo.findByFacultyId(facultyId));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<Course> create(@Valid @RequestBody CourseRequest req) {
        String code = req.code().trim().toUpperCase();
        if (courseRepo.existsByCodeIgnoreCase(code)) {
            throw ApiException.conflict("Course code " + code + " already exists.");
        }
        Course c = new Course();
        apply(c, req, code);
        return ResponseEntity.status(HttpStatus.CREATED).body(courseRepo.save(c));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<Course> update(@PathVariable Long id, @Valid @RequestBody CourseRequest req) {
        Course c = courseRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Course not found with id " + id));
        apply(c, req, req.code().trim().toUpperCase());
        return ResponseEntity.ok(courseRepo.save(c));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!courseRepo.existsById(id)) {
            throw ApiException.notFound("Course not found with id " + id);
        }
        courseRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        List<Course> all = courseRepo.findAll();
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("totalDepartments", deptRepo.count());
        map.put("totalCourses", all.size());
        map.put("totalEnrollments", enrollmentRepo.count());
        map.put("totalCreditsOffered", all.stream().mapToInt(Course::getCredits).sum());
        return ResponseEntity.ok(map);
    }

    private void apply(Course c, CourseRequest req, String code) {
        c.setCode(code);
        c.setTitle(req.title().trim());
        c.setDescription(req.description());
        c.setDepartmentCode(req.departmentCode().trim().toUpperCase());
        c.setSemester(req.semester());
        c.setCredits(req.credits());
        c.setFacultyId(req.facultyId());
        c.setFacultyName(req.facultyName());
        c.setMaxCapacity(req.maxCapacity() != null && req.maxCapacity() > 0 ? req.maxCapacity() : 60);
        c.setSchedule(req.schedule());
        if (req.status() != null) c.setStatus(req.status());
    }
}
