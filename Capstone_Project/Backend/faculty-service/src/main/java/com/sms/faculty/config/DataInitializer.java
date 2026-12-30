package com.sms.faculty.config;

import com.sms.faculty.entity.Faculty;
import com.sms.faculty.repository.FacultyRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final FacultyRepository repo;

    public DataInitializer(FacultyRepository repo) {
        this.repo = repo;
    }

    @Override
    public void run(String... args) {
        if (repo.count() > 0) return;
        repo.saveAll(List.of(
                make(2L, "FAC-101", "Ananya", "Sharma", "dr.sharma@sms.edu", "+91 98450 22001",
                        "Professor & HOD", "Ph.D. (IIT Bombay)", "Operating Systems & Distributed Architecture",
                        "CSE", "Computer Science & Engineering", "Block A · Room 304", LocalDate.of(2016, 7, 1)),
                make(3L, "FAC-102", "Vikram", "Patel", "prof.patel@sms.edu", "+91 98450 22002",
                        "Associate Professor", "M.Tech (IISc Bengaluru)", "Computer Networks & Machine Learning",
                        "CSE", "Computer Science & Engineering", "Block A · Room 312", LocalDate.of(2018, 1, 15)),
                make(4L, "FAC-103", "Meenakshi", "Iyer", "dr.iyer@sms.edu", "+91 98450 22003",
                        "Professor & HOD", "Ph.D. (IIT Madras)", "Digital Signal Processing & Embedded Systems",
                        "ECE", "Electronics & Communication Engineering", "Block B · Room 201", LocalDate.of(2015, 6, 10)),
                make(null, "FAC-104", "Arjun", "Nair", "arjun.nair@sms.edu", "+91 98450 22004",
                        "Assistant Professor", "M.Tech (NIT Surathkal)", "Full Stack Web & Cloud Engineering",
                        "IT", "Information Technology", "Block C · Room 108", LocalDate.of(2020, 8, 3)),
                make(null, "FAC-105", "Suresh", "Kulkarni", "suresh.kulkarni@sms.edu", "+91 98450 22005",
                        "Professor & HOD", "Ph.D. (IIT Delhi)", "Thermodynamics & Heat Transfer",
                        "ME", "Mechanical Engineering", "Block D · Room 102", LocalDate.of(2014, 7, 20))
        ));
    }

    private Faculty make(Long userId, String empId, String fn, String ln, String email, String phone,
                         String desig, String qual, String spec, String dept, String deptName, String office, LocalDate joined) {
        Faculty f = new Faculty();
        f.setUserId(userId);
        f.setEmployeeId(empId);
        f.setFirstName(fn);
        f.setLastName(ln);
        f.setEmail(email);
        f.setPhone(phone);
        f.setDesignation(desig);
        f.setQualification(qual);
        f.setSpecialization(spec);
        f.setDepartmentCode(dept);
        f.setDepartmentName(deptName);
        f.setOfficeLocation(office);
        f.setJoiningDate(joined);
        f.setStatus(Faculty.Status.ACTIVE);
        return f;
    }
}
