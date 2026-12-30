package com.sms.course.controller;

import com.sms.common.exception.ApiException;
import com.sms.course.entity.Course;
import com.sms.course.entity.Enrollment;
import com.sms.course.repository.CourseRepository;
import com.sms.course.repository.EnrollmentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {

    private final EnrollmentRepository enrollmentRepo;
    private final CourseRepository courseRepo;

    public EnrollmentController(EnrollmentRepository enrollmentRepo, CourseRepository courseRepo) {
        this.enrollmentRepo = enrollmentRepo;
        this.courseRepo = courseRepo;
    }

    public record EnrollRequest(
            @NotNull(message = "Student ID is required") Long studentId,
            String studentName,
            String studentRollNumber,
            @NotNull(message = "Course ID is required") Long courseId,
            String academicYear
    ) {}

    @GetMapping
    public ResponseEntity<List<Enrollment>> listAll() {
        return ResponseEntity.ok(enrollmentRepo.findAll());
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<Enrollment>> byStudent(@PathVariable Long studentId) {
        return ResponseEntity.ok(enrollmentRepo.findByStudentIdAndStatus(studentId, Enrollment.Status.ENROLLED));
    }

    @GetMapping("/course/{courseId}")
    public ResponseEntity<List<Enrollment>> byCourse(@PathVariable Long courseId) {
        return ResponseEntity.ok(enrollmentRepo.findByCourseIdAndStatus(courseId, Enrollment.Status.ENROLLED));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<Enrollment> enroll(@Valid @RequestBody EnrollRequest req) {
        Course course = courseRepo.findById(req.courseId())
                .orElseThrow(() -> ApiException.notFound("Course not found with id " + req.courseId()));

        var existingOpt = enrollmentRepo.findByStudentIdAndCourseId(req.studentId(), req.courseId());
        if (existingOpt.isPresent()) {
            Enrollment existing = existingOpt.get();
            if (existing.getStatus() == Enrollment.Status.ENROLLED) {
                throw ApiException.conflict("Student is already enrolled in " + course.getCode() + ".");
            }
            // Re-enroll if previously dropped
            if (course.getEnrolledCount() >= course.getMaxCapacity()) {
                throw ApiException.badRequest("Course " + course.getCode() + " has reached maximum capacity.");
            }
            existing.setStatus(Enrollment.Status.ENROLLED);
            course.setEnrolledCount(course.getEnrolledCount() + 1);
            courseRepo.save(course);
            return ResponseEntity.ok(enrollmentRepo.save(existing));
        }

        if (course.getEnrolledCount() >= course.getMaxCapacity()) {
            throw ApiException.badRequest("Course " + course.getCode() + " has reached maximum capacity.");
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setStudentId(req.studentId());
        enrollment.setStudentName(req.studentName());
        enrollment.setStudentRollNumber(req.studentRollNumber());
        enrollment.setCourseId(course.getId());
        enrollment.setCourseCode(course.getCode());
        enrollment.setCourseTitle(course.getTitle());
        enrollment.setDepartmentCode(course.getDepartmentCode());
        enrollment.setCredits(course.getCredits());
        enrollment.setSemester(course.getSemester());
        enrollment.setAcademicYear(req.academicYear() != null ? req.academicYear() : "2026-27");
        enrollment.setStatus(Enrollment.Status.ENROLLED);

        course.setEnrolledCount(course.getEnrolledCount() + 1);
        courseRepo.save(course);

        return ResponseEntity.status(HttpStatus.CREATED).body(enrollmentRepo.save(enrollment));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> drop(@PathVariable Long id) {
        Enrollment e = enrollmentRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Enrollment not found with id " + id));
        if (e.getStatus() == Enrollment.Status.ENROLLED) {
            e.setStatus(Enrollment.Status.DROPPED);
            enrollmentRepo.save(e);
            courseRepo.findById(e.getCourseId()).ifPresent(c -> {
                c.setEnrolledCount(Math.max(0, c.getEnrolledCount() - 1));
                courseRepo.save(c);
            });
        }
        return ResponseEntity.noContent().build();
    }
}
