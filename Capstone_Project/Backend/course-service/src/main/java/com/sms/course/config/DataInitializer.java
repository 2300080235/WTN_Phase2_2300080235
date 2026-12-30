package com.sms.course.config;

import com.sms.course.entity.Course;
import com.sms.course.entity.Department;
import com.sms.course.entity.Enrollment;
import com.sms.course.repository.CourseRepository;
import com.sms.course.repository.DepartmentRepository;
import com.sms.course.repository.EnrollmentRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final DepartmentRepository deptRepo;
    private final CourseRepository courseRepo;
    private final EnrollmentRepository enrollRepo;

    public DataInitializer(DepartmentRepository deptRepo,
                           CourseRepository courseRepo,
                           EnrollmentRepository enrollRepo) {
        this.deptRepo = deptRepo;
        this.courseRepo = courseRepo;
        this.enrollRepo = enrollRepo;
    }

    @Override
    public void run(String... args) {
        if (deptRepo.count() == 0) {
            deptRepo.saveAll(List.of(
                    dept("CSE", "Computer Science & Engineering", "Core computing, algorithms, AI, systems, and software engineering.", "Dr. Ananya Sharma", "Block A · Turing Wing", 180),
                    dept("ECE", "Electronics & Communication Engineering", "Signal processing, embedded hardware, VLSI, and wireless networks.", "Dr. Meenakshi Iyer", "Block B · Shannon Wing", 120),
                    dept("IT", "Information Technology", "Web technologies, cloud infrastructure, cybersecurity, and databases.", "Prof. Arjun Nair", "Block C · Berners-Lee Wing", 120),
                    dept("ME", "Mechanical Engineering", "Thermodynamics, robotics, CAD/CAM, and materials engineering.", "Dr. Suresh Kulkarni", "Block D · Newton Wing", 120)
            ));
        }

        if (courseRepo.count() == 0) {
            List<Course> courses = courseRepo.saveAll(List.of(
                    course("CS301", "Data Structures & Algorithms", "Trees, graphs, dynamic programming, greedy methods, and complexity analysis.", "CSE", 3, 4, 1L, "Dr. Ananya Sharma", 60, "Mon, Wed · 09:30 AM"),
                    course("CS302", "Database Management Systems", "Relational modeling, SQL optimization, indexing, transactions, and ACID.", "CSE", 3, 4, 2L, "Prof. Vikram Patel", 60, "Tue, Thu · 10:30 AM"),
                    course("CS501", "Operating Systems", "Processes, scheduling, concurrency, deadlocks, memory management, and file systems.", "CSE", 5, 4, 1L, "Dr. Ananya Sharma", 60, "Mon, Wed, Fri · 10:00 AM"),
                    course("CS502", "Computer Networks", "OSI/TCP-IP stack, routing protocols, congestion control, DNS, and HTTP/3.", "CSE", 5, 4, 2L, "Prof. Vikram Patel", 60, "Tue, Thu · 11:30 AM"),
                    course("CS503", "Software Engineering & Microservices", "Spring Boot microservices, REST APIs, CI/CD, Docker, and agile design.", "CSE", 5, 3, 1L, "Dr. Ananya Sharma", 50, "Mon, Wed · 02:00 PM"),
                    course("CS504", "Machine Learning Foundations", "Supervised and unsupervised learning, SVMs, neural networks, and model evaluation.", "CSE", 5, 4, 2L, "Prof. Vikram Patel", 45, "Tue, Thu · 02:30 PM"),
                    course("EC501", "Digital Signal Processing", "DFT, FFT, FIR/IIR filter design, z-transforms, and spectral analysis.", "ECE", 5, 4, 3L, "Dr. Meenakshi Iyer", 50, "Mon, Wed · 11:00 AM"),
                    course("EC502", "Embedded Systems", "ARM microcontrollers, RTOS scheduling, SPI/I2C protocols, and IoT interfacing.", "ECE", 5, 3, 3L, "Dr. Meenakshi Iyer", 40, "Fri · 02:00 PM"),
                    course("IT301", "Web Technologies & React", "Modern HTML/CSS, React 18+, state management, REST integration, and accessibility.", "IT", 3, 3, 4L, "Prof. Arjun Nair", 55, "Tue, Thu · 09:00 AM"),
                    course("ME301", "Thermodynamics", "Laws of thermodynamics, entropy, gas power cycles, and refrigeration.", "ME", 3, 4, 5L, "Dr. Suresh Kulkarni", 60, "Mon, Wed, Fri · 09:00 AM")
            ));

            if (enrollRepo.count() == 0) {
                // Aarav (id=1) intentionally NOT enrolled in CS504 so he can demo enrolling!
                enrollStudent(1L, "Aarav Kumar", "CSE2024001", courses, List.of("CS501", "CS502", "CS503"));
                enrollStudent(2L, "Diya Nair", "CSE2024002", courses, List.of("CS501", "CS502", "CS503", "CS504"));
                enrollStudent(3L, "Rohan Deshmukh", "ECE2024001", courses, List.of("EC501", "EC502", "CS502"));
                enrollStudent(4L, "Sneha Reddy", "IT2024001", courses, List.of("IT301", "CS301", "CS302"));
                enrollStudent(5L, "Kabir Singh", "CSE2024003", courses, List.of("CS501", "CS502"));
                enrollStudent(6L, "Priya Menon", "ME2024001", courses, List.of("ME301"));
                courseRepo.saveAll(courses);
            }
        }
    }

    private void enrollStudent(Long studentId, String name, String roll, List<Course> courses, List<String> codes) {
        for (String code : codes) {
            courses.stream().filter(c -> c.getCode().equals(code)).findFirst().ifPresent(c -> {
                Enrollment e = new Enrollment();
                e.setStudentId(studentId);
                e.setStudentName(name);
                e.setStudentRollNumber(roll);
                e.setCourseId(c.getId());
                e.setCourseCode(c.getCode());
                e.setCourseTitle(c.getTitle());
                e.setDepartmentCode(c.getDepartmentCode());
                e.setCredits(c.getCredits());
                e.setSemester(c.getSemester());
                e.setAcademicYear("2026-27");
                e.setStatus(Enrollment.Status.ENROLLED);
                enrollRepo.save(e);
                c.setEnrolledCount(c.getEnrolledCount() + 1);
            });
        }
    }

    private Department dept(String code, String name, String desc, String hod, String building, int seats) {
        Department d = new Department();
        d.setCode(code);
        d.setName(name);
        d.setDescription(desc);
        d.setHodName(hod);
        d.setBuilding(building);
        d.setTotalSeats(seats);
        return d;
    }

    private Course course(String code, String title, String desc, String dept, int sem, int credits,
                          Long facultyId, String facultyName, int cap, String schedule) {
        Course c = new Course();
        c.setCode(code);
        c.setTitle(title);
        c.setDescription(desc);
        c.setDepartmentCode(dept);
        c.setSemester(sem);
        c.setCredits(credits);
        c.setFacultyId(facultyId);
        c.setFacultyName(facultyName);
        c.setMaxCapacity(cap);
        c.setEnrolledCount(0);
        c.setSchedule(schedule);
        c.setStatus(Course.Status.ACTIVE);
        return c;
    }
}
