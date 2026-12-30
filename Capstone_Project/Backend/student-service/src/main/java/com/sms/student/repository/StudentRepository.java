package com.sms.student.repository;

import com.sms.student.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByUserId(Long userId);
    Optional<Student> findByEmailIgnoreCase(String email);
    Optional<Student> findByRollNumberIgnoreCase(String rollNumber);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByRollNumberIgnoreCase(String rollNumber);
    List<Student> findByDepartmentCodeIgnoreCase(String departmentCode);
    long countByStatus(Student.Status status);

    @Query("SELECT s FROM Student s WHERE " +
            "(:dept IS NULL OR UPPER(s.departmentCode) = UPPER(:dept)) AND " +
            "(:sem IS NULL OR s.semester = :sem) AND " +
            "(:q IS NULL OR LOWER(CONCAT(s.firstName, ' ', s.lastName)) LIKE LOWER(CONCAT('%', :q, '%')) " +
            "OR LOWER(s.rollNumber) LIKE LOWER(CONCAT('%', :q, '%')) " +
            "OR LOWER(s.email) LIKE LOWER(CONCAT('%', :q, '%')))")
    List<Student> search(@Param("dept") String dept, @Param("sem") Integer sem, @Param("q") String q);
}
