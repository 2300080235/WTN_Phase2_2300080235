package com.sms.result.config;

import com.sms.result.entity.ResultRecord;
import com.sms.result.repository.ResultRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final ResultRepository repo;

    public DataInitializer(ResultRepository repo) {
        this.repo = repo;
    }

    @Override
    public void run(String... args) {
        if (repo.count() > 0) return;

        repo.saveAll(List.of(
                // Semester 4 historical records for SGPA progression chart
                make(1L, "Aarav Kumar", "CSE2024001", "CSE", 101L, "CS401", "Design & Analysis of Algorithms", 4, 4, "2025-26", 35, 50),
                make(1L, "Aarav Kumar", "CSE2024001", "CSE", 102L, "CS402", "Theory of Computation", 3, 4, "2025-26", 31, 44),
                make(1L, "Aarav Kumar", "CSE2024001", "CSE", 103L, "CS403", "Microprocessors & Architecture", 4, 4, "2025-26", 34, 47),

                make(2L, "Diya Nair", "CSE2024002", "CSE", 101L, "CS401", "Design & Analysis of Algorithms", 4, 4, "2025-26", 38, 56),
                make(2L, "Diya Nair", "CSE2024002", "CSE", 102L, "CS402", "Theory of Computation", 3, 4, "2025-26", 36, 52),
                make(2L, "Diya Nair", "CSE2024002", "CSE", 103L, "CS403", "Microprocessors & Architecture", 4, 4, "2025-26", 37, 54),

                // Semester 5 current results (Course IDs match CourseService seed IDs)
                make(1L, "Aarav Kumar", "CSE2024001", "CSE", 3L, "CS501", "Operating Systems", 4, 5, "2026-27", 36, 51),
                make(1L, "Aarav Kumar", "CSE2024001", "CSE", 4L, "CS502", "Computer Networks", 4, 5, "2026-27", 34, 46),
                make(1L, "Aarav Kumar", "CSE2024001", "CSE", 5L, "CS503", "Software Engineering & Microservices", 3, 5, "2026-27", 37, 54),

                make(2L, "Diya Nair", "CSE2024002", "CSE", 3L, "CS501", "Operating Systems", 4, 5, "2026-27", 39, 55),
                make(2L, "Diya Nair", "CSE2024002", "CSE", 4L, "CS502", "Computer Networks", 4, 5, "2026-27", 37, 53),
                make(2L, "Diya Nair", "CSE2024002", "CSE", 5L, "CS503", "Software Engineering & Microservices", 3, 5, "2026-27", 38, 56),
                make(2L, "Diya Nair", "CSE2024002", "CSE", 6L, "CS504", "Machine Learning Foundations", 4, 5, "2026-27", 35, 50),

                make(5L, "Kabir Singh", "CSE2024003", "CSE", 3L, "CS501", "Operating Systems", 4, 5, "2026-27", 24, 31),
                make(5L, "Kabir Singh", "CSE2024003", "CSE", 4L, "CS502", "Computer Networks", 4, 5, "2026-27", 19, 17), // Fail example

                make(3L, "Rohan Deshmukh", "ECE2024001", "ECE", 7L, "EC501", "Digital Signal Processing", 4, 5, "2026-27", 33, 45),
                make(3L, "Rohan Deshmukh", "ECE2024001", "ECE", 8L, "EC502", "Embedded Systems", 3, 5, "2026-27", 35, 49),

                make(4L, "Sneha Reddy", "IT2024001", "IT", 9L, "IT301", "Web Technologies & React", 3, 3, "2026-27", 38, 53),
                make(4L, "Sneha Reddy", "IT2024001", "IT", 1L, "CS301", "Data Structures & Algorithms", 4, 3, "2026-27", 32, 46),

                make(6L, "Priya Menon", "ME2024001", "ME", 10L, "ME301", "Thermodynamics", 4, 3, "2026-27", 30, 42)
        ));
    }

    private ResultRecord make(Long studentId, String sName, String roll, String dept,
                              Long courseId, String cCode, String cTitle, int credits,
                              int sem, String year, double internal, double external) {
        ResultRecord r = new ResultRecord();
        r.setStudentId(studentId);
        r.setStudentName(sName);
        r.setStudentRollNumber(roll);
        r.setDepartmentCode(dept);
        r.setCourseId(courseId);
        r.setCourseCode(cCode);
        r.setCourseTitle(cTitle);
        r.setCredits(credits);
        r.setSemester(sem);
        r.setAcademicYear(year);
        r.setInternalMarks(internal);
        r.setExternalMarks(external);
        r.computeGrade();
        return r;
    }
}
