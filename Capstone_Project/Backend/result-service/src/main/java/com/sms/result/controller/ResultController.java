package com.sms.result.controller;

import com.sms.common.exception.ApiException;
import com.sms.result.entity.ResultRecord;
import com.sms.result.entity.ResultRecord.ResultStatus;
import com.sms.result.repository.ResultRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class ResultController {

    private static final List<String> GRADE_ORDER = List.of("O", "A+", "A", "B+", "B", "C", "F");

    private final ResultRepository repo;

    public ResultController(ResultRepository repo) {
        this.repo = repo;
    }

    public record ResultRequest(
            @NotNull Long studentId,
            String studentName,
            String studentRollNumber,
            String departmentCode,
            @NotNull Long courseId,
            @NotBlank String courseCode,
            @NotBlank String courseTitle,
            @NotNull Integer credits,
            @NotNull Integer semester,
            String academicYear,
            @NotNull @DecimalMin("0.0") @DecimalMax("40.0") Double internalMarks,
            @NotNull @DecimalMin("0.0") @DecimalMax("60.0") Double externalMarks,
            String remarks
    ) {}

    public record SemesterReport(
            int semester,
            int totalCredits,
            int earnedCredits,
            double sgpa,
            double averagePercentage,
            int passedCount,
            int failedCount,
            List<ResultRecord> results
    ) {}

    public record StudentPerformanceReport(
            Long studentId,
            String studentName,
            String studentRollNumber,
            String departmentCode,
            double cgpa,
            int totalCredits,
            int earnedCredits,
            int totalSubjects,
            int passedSubjects,
            int failedSubjects,
            double overallPercentage,
            String standing,
            List<SemesterReport> semesters
    ) {}

    public record TopPerformer(
            Long studentId,
            String studentName,
            String studentRollNumber,
            String departmentCode,
            double cgpa,
            double averagePercentage,
            int subjectsCount
    ) {}

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    @GetMapping("/results")
    public ResponseEntity<List<ResultRecord>> listAll() {
        return ResponseEntity.ok(repo.findAll());
    }

    @GetMapping("/results/student/{studentId}")
    public ResponseEntity<List<ResultRecord>> byStudent(
            @PathVariable Long studentId,
            @RequestParam(required = false) Integer semester) {
        if (semester != null) {
            return ResponseEntity.ok(repo.findByStudentIdAndSemesterOrderByCourseCodeAsc(studentId, semester));
        }
        return ResponseEntity.ok(repo.findByStudentIdOrderBySemesterAscCourseCodeAsc(studentId));
    }

    @GetMapping("/results/course/{courseId}")
    public ResponseEntity<List<ResultRecord>> byCourse(
            @PathVariable Long courseId,
            @RequestParam(required = false) Integer semester) {
        if (semester != null) {
            return ResponseEntity.ok(repo.findByCourseIdAndSemesterOrderByTotalMarksDesc(courseId, semester));
        }
        return ResponseEntity.ok(repo.findByCourseIdOrderByTotalMarksDesc(courseId));
    }

    @PostMapping("/results")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @Transactional
    public ResponseEntity<ResultRecord> saveOrUpdate(@Valid @RequestBody ResultRequest req) {
        ResultRecord rec = repo.findByStudentIdAndCourseIdAndSemester(req.studentId(), req.courseId(), req.semester())
                .orElseGet(ResultRecord::new);
        apply(rec, req);
        return ResponseEntity.ok(repo.save(rec));
    }

    @PostMapping("/results/bulk")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @Transactional
    public ResponseEntity<List<ResultRecord>> saveBulk(@Valid @RequestBody List<ResultRequest> requests) {
        List<ResultRecord> saved = new ArrayList<>();
        for (ResultRequest req : requests) {
            ResultRecord rec = repo.findByStudentIdAndCourseIdAndSemester(req.studentId(), req.courseId(), req.semester())
                    .orElseGet(ResultRecord::new);
            apply(rec, req);
            saved.add(repo.save(rec));
        }
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/results/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @Transactional
    public ResponseEntity<ResultRecord> update(@PathVariable Long id, @Valid @RequestBody ResultRequest req) {
        ResultRecord rec = repo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Result record not found with id " + id));
        apply(rec, req);
        return ResponseEntity.ok(repo.save(rec));
    }

    @DeleteMapping("/results/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repo.existsById(id)) {
            throw ApiException.notFound("Result record not found with id " + id);
        }
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports/student/{studentId}")
    public ResponseEntity<StudentPerformanceReport> studentReport(@PathVariable Long studentId) {
        List<ResultRecord> all = repo.findByStudentIdOrderBySemesterAscCourseCodeAsc(studentId);
        if (all.isEmpty()) {
            return ResponseEntity.ok(new StudentPerformanceReport(
                    studentId, "", "", "", 0.0, 0, 0, 0, 0, 0, 0.0, "Pending Results", List.of()
            ));
        }
        ResultRecord sample = all.get(0);
        Map<Integer, List<ResultRecord>> bySem = all.stream()
                .collect(Collectors.groupingBy(ResultRecord::getSemester, TreeMap::new, Collectors.toList()));

        List<SemesterReport> semReports = new ArrayList<>();
        int totalCredits = 0;
        int earnedCredits = 0;
        double weightedPoints = 0.0;
        double sumMarks = 0.0;
        int passed = 0;
        int failed = 0;

        for (var entry : bySem.entrySet()) {
            int sem = entry.getKey();
            List<ResultRecord> list = entry.getValue();
            int semCredits = list.stream().mapToInt(ResultRecord::getCredits).sum();
            int semEarned = list.stream().filter(r -> r.getResultStatus() == ResultStatus.PASS).mapToInt(ResultRecord::getCredits).sum();
            double semWeighted = list.stream().mapToDouble(r -> r.getGradePoints() * r.getCredits()).sum();
            double sgpa = semCredits == 0 ? 0.0 : round2(semWeighted / semCredits);
            double avgPct = list.stream().mapToDouble(ResultRecord::getTotalMarks).average().orElse(0.0);
            int p = (int) list.stream().filter(r -> r.getResultStatus() == ResultStatus.PASS).count();
            int f = list.size() - p;

            semReports.add(new SemesterReport(sem, semCredits, semEarned, sgpa, round2(avgPct), p, f, list));

            totalCredits += semCredits;
            earnedCredits += semEarned;
            weightedPoints += semWeighted;
            sumMarks += list.stream().mapToDouble(ResultRecord::getTotalMarks).sum();
            passed += p;
            failed += f;
        }

        double cgpa = totalCredits == 0 ? 0.0 : round2(weightedPoints / totalCredits);
        double overallPct = round2(sumMarks / all.size());
        String standing = failed > 0 ? "Needs Improvement" :
                cgpa >= 9.0 ? "First Class with Distinction" :
                cgpa >= 7.5 ? "First Class" :
                cgpa >= 6.0 ? "Second Class" : "Pass";

        return ResponseEntity.ok(new StudentPerformanceReport(
                studentId, sample.getStudentName(), sample.getStudentRollNumber(), sample.getDepartmentCode(),
                cgpa, totalCredits, earnedCredits, all.size(), passed, failed, overallPct, standing, semReports
        ));
    }

    @GetMapping("/reports/course/{courseId}")
    public ResponseEntity<Map<String, Object>> courseReport(@PathVariable Long courseId) {
        List<ResultRecord> list = repo.findByCourseIdOrderByTotalMarksDesc(courseId);
        if (list.isEmpty()) {
            return ResponseEntity.ok(Map.of(
                    "courseId", courseId,
                    "totalStudents", 0,
                    "passRate", 0.0,
                    "averageMarks", 0.0,
                    "gradeDistribution", Map.of(),
                    "results", List.of()
            ));
        }
        long passed = list.stream().filter(r -> r.getResultStatus() == ResultStatus.PASS).count();
        double avg = list.stream().mapToDouble(ResultRecord::getTotalMarks).average().orElse(0.0);
        double highest = list.stream().mapToDouble(ResultRecord::getTotalMarks).max().orElse(0.0);
        double lowest = list.stream().mapToDouble(ResultRecord::getTotalMarks).min().orElse(0.0);
        Map<String, Long> dist = initGradeDistribution(list);

        ResultRecord sample = list.get(0);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("courseId", courseId);
        out.put("courseCode", sample.getCourseCode());
        out.put("courseTitle", sample.getCourseTitle());
        out.put("totalStudents", list.size());
        out.put("passedCount", passed);
        out.put("failedCount", list.size() - passed);
        out.put("passRate", round2((passed * 100.0) / list.size()));
        out.put("averageMarks", round2(avg));
        out.put("highestMarks", round2(highest));
        out.put("lowestMarks", round2(lowest));
        out.put("gradeDistribution", dist);
        out.put("results", list);
        return ResponseEntity.ok(out);
    }

    @GetMapping("/reports/overview")
    public ResponseEntity<Map<String, Object>> overview() {
        List<ResultRecord> all = repo.findAll();
        long total = all.size();
        long passed = all.stream().filter(r -> r.getResultStatus() == ResultStatus.PASS).count();
        double avgMarks = all.stream().mapToDouble(ResultRecord::getTotalMarks).average().orElse(0.0);
        double passRate = total == 0 ? 0.0 : round2((passed * 100.0) / total);

        Map<String, Long> gradeDist = initGradeDistribution(all);

        // Department average marks
        Map<String, Double> deptAvg = all.stream()
                .filter(r -> r.getDepartmentCode() != null && !r.getDepartmentCode().isBlank())
                .collect(Collectors.groupingBy(ResultRecord::getDepartmentCode, TreeMap::new,
                        Collectors.collectingAndThen(Collectors.averagingDouble(ResultRecord::getTotalMarks), this::round2)));

        // Top performers by CGPA
        Map<Long, List<ResultRecord>> byStudent = all.stream()
                .collect(Collectors.groupingBy(ResultRecord::getStudentId));
        List<TopPerformer> top = new ArrayList<>();
        for (var e : byStudent.entrySet()) {
            List<ResultRecord> sList = e.getValue();
            int credits = sList.stream().mapToInt(ResultRecord::getCredits).sum();
            double weighted = sList.stream().mapToDouble(r -> r.getGradePoints() * r.getCredits()).sum();
            double cgpa = credits == 0 ? 0.0 : round2(weighted / credits);
            double avg = round2(sList.stream().mapToDouble(ResultRecord::getTotalMarks).average().orElse(0.0));
            ResultRecord sample = sList.get(0);
            top.add(new TopPerformer(
                    sample.getStudentId(), sample.getStudentName(), sample.getStudentRollNumber(),
                    sample.getDepartmentCode(), cgpa, avg, sList.size()
            ));
        }
        top.sort(Comparator.comparingDouble(TopPerformer::cgpa).reversed()
                .thenComparingDouble(TopPerformer::averagePercentage).reversed());

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("totalResultsPublished", total);
        resp.put("passRate", passRate);
        resp.put("averageMarks", round2(avgMarks));
        resp.put("gradeDistribution", gradeDist);
        resp.put("departmentAverages", deptAvg);
        resp.put("topPerformers", top);
        return ResponseEntity.ok(resp);
    }

    private Map<String, Long> initGradeDistribution(List<ResultRecord> records) {
        Map<String, Long> dist = new LinkedHashMap<>();
        for (String g : GRADE_ORDER) dist.put(g, 0L);
        for (ResultRecord r : records) {
            dist.merge(r.getGrade(), 1L, Long::sum);
        }
        return dist;
    }

    private void apply(ResultRecord rec, ResultRequest req) {
        rec.setStudentId(req.studentId());
        rec.setStudentName(req.studentName());
        rec.setStudentRollNumber(req.studentRollNumber());
        rec.setDepartmentCode(req.departmentCode() != null ? req.departmentCode().trim().toUpperCase() : "CSE");
        rec.setCourseId(req.courseId());
        rec.setCourseCode(req.courseCode().trim().toUpperCase());
        rec.setCourseTitle(req.courseTitle().trim());
        rec.setCredits(req.credits());
        rec.setSemester(req.semester());
        rec.setAcademicYear(req.academicYear() != null ? req.academicYear() : "2026-27");
        rec.setInternalMarks(req.internalMarks());
        rec.setExternalMarks(req.externalMarks());
        rec.setRemarks(req.remarks());
        rec.setPublishedAt(Instant.now());
        rec.computeGrade();
    }
}
