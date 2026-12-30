package com.sms.student.config;

import com.sms.student.entity.Student;
import com.sms.student.repository.StudentRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final StudentRepository repo;

    public DataInitializer(StudentRepository repo) {
        this.repo = repo;
    }

    @Override
    public void run(String... args) {
        if (repo.count() > 0) return;
        repo.saveAll(List.of(
                make(5L, "CSE2024001", "Aarav", "Kumar", "aarav.kumar@sms.edu", "+91 98765 11001",
                        LocalDate.of(2005, 4, 14), "Male", "14 Indiranagar 100ft Rd, Bengaluru", "Rajeev Kumar", "+91 98765 11000",
                        "CSE", "Computer Science & Engineering", 5, "2024-2028"),
                make(6L, "CSE2024002", "Diya", "Nair", "diya.nair@sms.edu", "+91 98765 11002",
                        LocalDate.of(2005, 7, 22), "Female", "28 Marine Drive, Kochi", "Sunil Nair", "+91 98765 11092",
                        "CSE", "Computer Science & Engineering", 5, "2024-2028"),
                make(7L, "ECE2024001", "Rohan", "Deshmukh", "rohan.deshmukh@sms.edu", "+91 98765 11003",
                        LocalDate.of(2005, 1, 9), "Male", "7 FC Road, Pune", "Prakash Deshmukh", "+91 98765 11093",
                        "ECE", "Electronics & Communication Engineering", 5, "2024-2028"),
                make(8L, "IT2024001", "Sneha", "Reddy", "sneha.reddy@sms.edu", "+91 98765 11004",
                        LocalDate.of(2006, 3, 18), "Female", "42 Jubilee Hills, Hyderabad", "Venkat Reddy", "+91 98765 11094",
                        "IT", "Information Technology", 3, "2025-2029"),
                make(9L, "CSE2024003", "Kabir", "Singh", "kabir.singh@sms.edu", "+91 98765 11005",
                        LocalDate.of(2005, 11, 30), "Male", "19 Sector 17, Chandigarh", "Harpreet Singh", "+91 98765 11095",
                        "CSE", "Computer Science & Engineering", 5, "2024-2028"),
                make(10L, "ME2024001", "Priya", "Menon", "priya.menon@sms.edu", "+91 98765 11006",
                        LocalDate.of(2006, 8, 5), "Female", "11 Adyar, Chennai", "Ramesh Menon", "+91 98765 11096",
                        "ME", "Mechanical Engineering", 3, "2025-2029")
        ));
    }

    private Student make(Long userId, String roll, String fn, String ln, String email, String phone,
                         LocalDate dob, String gender, String addr, String gName, String gPhone,
                         String dept, String deptName, int sem, String batch) {
        Student s = new Student();
        s.setUserId(userId);
        s.setRollNumber(roll);
        s.setFirstName(fn);
        s.setLastName(ln);
        s.setEmail(email);
        s.setPhone(phone);
        s.setDateOfBirth(dob);
        s.setGender(gender);
        s.setAddress(addr);
        s.setGuardianName(gName);
        s.setGuardianPhone(gPhone);
        s.setDepartmentCode(dept);
        s.setDepartmentName(deptName);
        s.setSemester(sem);
        s.setBatchYear(batch);
        s.setStatus(Student.Status.ACTIVE);
        return s;
    }
}
