package com.sms.attendance.config;

import com.sms.attendance.entity.AttendanceRecord;
import com.sms.attendance.entity.AttendanceRecord.Status;
import com.sms.attendance.repository.AttendanceRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final AttendanceRepository repo;

    public DataInitializer(AttendanceRepository repo) {
        this.repo = repo;
    }

    @Override
    public void run(String... args) {
        if (repo.count() > 0) return;

        List<AttendanceRecord> records = new ArrayList<>();
        LocalDate base = LocalDate.now().minusDays(28);

        // Course IDs match CourseService seed order:
        // 1=CS301, 2=CS302, 3=CS501, 4=CS502, 5=CS503, 6=CS504, 7=EC501, 8=EC502, 9=IT301, 10=ME301
        seedSeries(records, 1L, "Aarav Kumar", "CSE2024001", 3L, "CS501", "Operating Systems", 1L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.LATE, Status.PRESENT, Status.PRESENT});
        seedSeries(records, 1L, "Aarav Kumar", "CSE2024001", 4L, "CS502", "Computer Networks", 2L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT});
        // Intentionally 6/9 = 66.7% to showcase low-attendance warning (<75%)
        seedSeries(records, 1L, "Aarav Kumar", "CSE2024001", 5L, "CS503", "Software Engineering & Microservices", 1L, base,
                new Status[]{Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT});

        seedSeries(records, 2L, "Diya Nair", "CSE2024002", 3L, "CS501", "Operating Systems", 1L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT});
        seedSeries(records, 2L, "Diya Nair", "CSE2024002", 4L, "CS502", "Computer Networks", 2L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.LATE, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.PRESENT});
        seedSeries(records, 2L, "Diya Nair", "CSE2024002", 5L, "CS503", "Software Engineering & Microservices", 1L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.EXCUSED, Status.PRESENT, Status.PRESENT, Status.PRESENT});
        seedSeries(records, 2L, "Diya Nair", "CSE2024002", 6L, "CS504", "Machine Learning Foundations", 2L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT});

        // Kabir Singh low attendance in CS501 (5/8 = 62.5%)
        seedSeries(records, 5L, "Kabir Singh", "CSE2024003", 3L, "CS501", "Operating Systems", 1L, base,
                new Status[]{Status.PRESENT, Status.ABSENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT});
        seedSeries(records, 5L, "Kabir Singh", "CSE2024003", 4L, "CS502", "Computer Networks", 2L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.PRESENT});

        seedSeries(records, 3L, "Rohan Deshmukh", "ECE2024001", 7L, "EC501", "Digital Signal Processing", 3L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT});
        seedSeries(records, 3L, "Rohan Deshmukh", "ECE2024001", 8L, "EC502", "Embedded Systems", 3L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.PRESENT});

        seedSeries(records, 4L, "Sneha Reddy", "IT2024001", 9L, "IT301", "Web Technologies & React", 4L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT});
        seedSeries(records, 4L, "Sneha Reddy", "IT2024001", 1L, "CS301", "Data Structures & Algorithms", 1L, base,
                new Status[]{Status.PRESENT, Status.PRESENT, Status.ABSENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT, Status.PRESENT});

        repo.saveAll(records);
    }

    private void seedSeries(List<AttendanceRecord> list, Long studentId, String sName, String roll,
                            Long courseId, String cCode, String cTitle, Long facId,
                            LocalDate start, Status[] statuses) {
        for (int i = 0; i < statuses.length; i++) {
            AttendanceRecord r = new AttendanceRecord();
            r.setStudentId(studentId);
            r.setStudentName(sName);
            r.setStudentRollNumber(roll);
            r.setCourseId(courseId);
            r.setCourseCode(cCode);
            r.setCourseTitle(cTitle);
            r.setMarkedByFacultyId(facId);
            r.setAttendanceDate(start.plusDays(i * 2L));
            r.setStatus(statuses[i]);
            r.setRemarks(statuses[i] == Status.EXCUSED ? "Technical symposium duty" :
                    statuses[i] == Status.LATE ? "Arrived 10 mins late" : "");
            list.add(r);
        }
    }
}
