package com.sms.faculty.repository;

import com.sms.faculty.entity.Faculty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FacultyRepository extends JpaRepository<Faculty, Long> {
    Optional<Faculty> findByUserId(Long userId);
    Optional<Faculty> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<Faculty> findByDepartmentCodeIgnoreCase(String departmentCode);

    @Query("SELECT f FROM Faculty f WHERE " +
            "(:dept IS NULL OR UPPER(f.departmentCode) = UPPER(:dept)) AND " +
            "(:q IS NULL OR LOWER(CONCAT(f.firstName, ' ', f.lastName)) LIKE LOWER(CONCAT('%', :q, '%')) " +
            "OR LOWER(f.employeeId) LIKE LOWER(CONCAT('%', :q, '%')) " +
            "OR LOWER(f.specialization) LIKE LOWER(CONCAT('%', :q, '%')))")
    List<Faculty> search(@Param("dept") String dept, @Param("q") String q);
}
