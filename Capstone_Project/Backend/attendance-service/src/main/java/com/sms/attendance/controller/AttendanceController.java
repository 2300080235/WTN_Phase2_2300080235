package com.sms.attendance.controller;

import com.sms.attendance.entity.AttendanceRecord;
import com.sms.attendance.entity.AttendanceRecord.Status;
import com.sms.attendance.repository.AttendanceRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceRepository repo;

    public AttendanceController(AttendanceRepository repo) {
        this.repo = repo;
    }

    public record MarkRequest(
            @NotNull Long studentId,
            String studentName,
            String studentRollNumber,
            @NotNull Long courseId,
            @NotBlank String courseCode,
            String courseTitle,
            Long markedByFacultyId,
            @NotNull LocalDate date,
            @NotNull Status status,
            String remarks
    ) {}

    public record BulkMarkItem(
            @NotNull Long studentId,
            String studentName,
            String studentRollNumber,
            @NotNull Status status,
            String remarks
    ) {}

    public record BulkMarkRequest(
            @NotNull Long courseId,
            @NotBlank String courseCode,
            String courseTitle,
            Long markedByFacultyId,
            @NotNull LocalDate date,
            @NotNull List<BulkMarkItem> records
    ) {}

    public record CourseAttendanceSummary(
            Long courseId,
            String courseCode,
            String courseTitle,
            long totalClasses,
            long attendedClasses,
            long absentClasses,
            long lateClasses,
            long excusedClasses,
            double percentage,
            boolean belowThreshold
    ) {}

    public record StudentAttendanceSummary(
            Long studentId,
            long totalClasses,
            long attendedClasses,
            double overallPercentage,
            boolean hasShortage,
            List<CourseAttendanceSummary> courses
    ) {}

    public record LowAttendanceAlert(
            Long studentId,
            String studentName,
            String studentRollNumber,
            Long courseId,
            String courseCode,
            String courseTitle,
            long attendedClasses,
            long totalClasses,
            double percentage
    ) {}

    private boolean isAttended(Status s) {
        return s == Status.PRESENT || s == Status.LATE || s == Status.EXCUSED;
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    @PostMapping("/mark")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @Transactional
    public ResponseEntity<AttendanceRecord> markSingle(@Valid @RequestBody MarkRequest req) {
        AttendanceRecord rec = repo.findByStudentIdAndCourseIdAndAttendanceDate(req.studentId(), req.courseId(), req.date())
                .orElseGet(AttendanceRecord::new);
        rec.setStudentId(req.studentId());
        rec.setStudentName(req.studentName());
        rec.setStudentRollNumber(req.studentRollNumber());
        rec.setCourseId(req.courseId());
        rec.setCourseCode(req.courseCode().trim().toUpperCase());
        rec.setCourseTitle(req.courseTitle());
        rec.setMarkedByFacultyId(req.markedByFacultyId());
        rec.setAttendanceDate(req.date());
        rec.setStatus(req.status());
        rec.setRemarks(req.remarks());
        rec.setMarkedAt(Instant.now());
        return ResponseEntity.ok(repo.save(rec));
    }

    @PostMapping("/mark-bulk")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @Transactional
    public ResponseEntity<List<AttendanceRecord>> markBulk(@Valid @RequestBody BulkMarkRequest req) {
        List<AttendanceRecord> saved = new ArrayList<>();
        for (BulkMarkItem item : req.records()) {
            AttendanceRecord rec = repo.findByStudentIdAndCourseIdAndAttendanceDate(item.studentId(), req.courseId(), req.date())
                    .orElseGet(AttendanceRecord::new);
            rec.setStudentId(item.studentId());
            rec.setStudentName(item.studentName());
            rec.setStudentRollNumber(item.studentRollNumber());
            rec.setCourseId(req.courseId());
            rec.setCourseCode(req.courseCode().trim().toUpperCase());
            rec.setCourseTitle(req.courseTitle());
            rec.setMarkedByFacultyId(req.markedByFacultyId());
            rec.setAttendanceDate(req.date());
            rec.setStatus(item.status());
            rec.setRemarks(item.remarks());
            rec.setMarkedAt(Instant.now());
            saved.add(repo.save(rec));
        }
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<AttendanceRecord>> byStudent(
            @PathVariable Long studentId,
            @RequestParam(required = false) Long courseId) {
        if (courseId != null) {
            return ResponseEntity.ok(repo.findByStudentIdAndCourseIdOrderByAttendanceDateDesc(studentId, courseId));
        }
        return ResponseEntity.ok(repo.findByStudentIdOrderByAttendanceDateDesc(studentId));
    }

    @GetMapping("/student/{studentId}/summary")
    public ResponseEntity<StudentAttendanceSummary> studentSummary(@PathVariable Long studentId) {
        List<AttendanceRecord> all = repo.findByStudentIdOrderByAttendanceDateDesc(studentId);
        Map<Long, List<AttendanceRecord>> byCourse = all.stream()
                .collect(Collectors.groupingBy(AttendanceRecord::getCourseId, LinkedHashMap::new, Collectors.toList()));

        List<CourseAttendanceSummary> summaries = new ArrayList<>();
        long overallTotal = 0;
        long overallAttended = 0;

        for (var entry : byCourse.entrySet()) {
            List<AttendanceRecord> list = entry.getValue();
            AttendanceRecord sample = list.get(0);
            long total = list.size();
            long attended = list.stream().filter(r -> isAttended(r.getStatus())).count();
            long absent = list.stream().filter(r -> r.getStatus() == Status.ABSENT).count();
            long late = list.stream().filter(r -> r.getStatus() == Status.LATE).count();
            long excused = list.stream().filter(r -> r.getStatus() == Status.EXCUSED).count();
            double pct = total == 0 ? 0.0 : round1((attended * 100.0) / total);
            summaries.add(new CourseAttendanceSummary(
                    sample.getCourseId(), sample.getCourseCode(), sample.getCourseTitle(),
                    total, attended, absent, late, excused, pct, pct < 75.0
            ));
            overallTotal += total;
            overallAttended += attended;
        }
        summaries.sort(Comparator.comparing(CourseAttendanceSummary::courseCode));
        double overallPct = overallTotal == 0 ? 0.0 : round1((overallAttended * 100.0) / overallTotal);
        boolean shortage = summaries.stream().anyMatch(CourseAttendanceSummary::belowThreshold) || (overallTotal > 0 && overallPct < 75.0);
        return ResponseEntity.ok(new StudentAttendanceSummary(studentId, overallTotal, overallAttended, overallPct, shortage, summaries));
    }

    @GetMapping("/course/{courseId}")
    public ResponseEntity<List<AttendanceRecord>> byCourse(
            @PathVariable Long courseId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        if (date != null) {
            return ResponseEntity.ok(repo.findByCourseIdAndAttendanceDate(courseId, date));
        }
        return ResponseEntity.ok(repo.findByCourseIdOrderByAttendanceDateDesc(courseId));
    }

    @GetMapping("/low-attendance")
    public ResponseEntity<List<LowAttendanceAlert>> lowAttendance(
            @RequestParam(defaultValue = "75") double threshold) {
        List<AttendanceRecord> all = repo.findAll();
        Map<String, List<AttendanceRecord>> grouped = all.stream()
                .collect(Collectors.groupingBy(r -> r.getStudentId() + ":" + r.getCourseId()));
        List<LowAttendanceAlert> alerts = new ArrayList<>();
        for (List<AttendanceRecord> list : grouped.values()) {
            long total = list.size();
            long attended = list.stream().filter(r -> isAttended(r.getStatus())).count();
            double pct = total == 0 ? 0.0 : round1((attended * 100.0) / total);
            if (pct < threshold) {
                AttendanceRecord sample = list.get(0);
                alerts.add(new LowAttendanceAlert(
                        sample.getStudentId(), sample.getStudentName(), sample.getStudentRollNumber(),
                        sample.getCourseId(), sample.getCourseCode(), sample.getCourseTitle(),
                        attended, total, pct
                ));
            }
        }
        alerts.sort(Comparator.comparingDouble(LowAttendanceAlert::percentage));
        return ResponseEntity.ok(alerts);
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        List<AttendanceRecord> all = repo.findAll();
        long total = all.size();
        long attended = all.stream().filter(r -> isAttended(r.getStatus())).count();
        double avgPct = total == 0 ? 0.0 : round1((attended * 100.0) / total);
        return ResponseEntity.ok(Map.of(
                "totalRecords", total,
                "presentCount", all.stream().filter(r -> r.getStatus() == Status.PRESENT).count(),
                "absentCount", all.stream().filter(r -> r.getStatus() == Status.ABSENT).count(),
                "averageAttendance", avgPct
        ));
    }
}
