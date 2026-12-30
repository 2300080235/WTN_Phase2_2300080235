package com.sms.course.controller;

import com.sms.common.exception.ApiException;
import com.sms.course.entity.Department;
import com.sms.course.repository.DepartmentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

    private final DepartmentRepository repo;

    public DepartmentController(DepartmentRepository repo) {
        this.repo = repo;
    }

    public record DepartmentRequest(
            @NotBlank(message = "Department code is required") String code,
            @NotBlank(message = "Department name is required") String name,
            String description,
            String hodName,
            String building,
            Integer totalSeats
    ) {}

    @GetMapping
    public ResponseEntity<List<Department>> list() {
        return ResponseEntity.ok(repo.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Department> getById(@PathVariable Long id) {
        return ResponseEntity.ok(repo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Department not found with id " + id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Department> create(@Valid @RequestBody DepartmentRequest req) {
        String code = req.code().trim().toUpperCase();
        if (repo.existsByCodeIgnoreCase(code)) {
            throw ApiException.conflict("Department code " + code + " already exists.");
        }
        Department d = new Department();
        d.setCode(code);
        d.setName(req.name().trim());
        d.setDescription(req.description());
        d.setHodName(req.hodName());
        d.setBuilding(req.building());
        d.setTotalSeats(req.totalSeats() != null ? req.totalSeats() : 120);
        return ResponseEntity.status(HttpStatus.CREATED).body(repo.save(d));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Department> update(@PathVariable Long id, @Valid @RequestBody DepartmentRequest req) {
        Department d = repo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Department not found with id " + id));
        d.setCode(req.code().trim().toUpperCase());
        d.setName(req.name().trim());
        d.setDescription(req.description());
        d.setHodName(req.hodName());
        d.setBuilding(req.building());
        if (req.totalSeats() != null) d.setTotalSeats(req.totalSeats());
        return ResponseEntity.ok(repo.save(d));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repo.existsById(id)) {
            throw ApiException.notFound("Department not found with id " + id);
        }
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
