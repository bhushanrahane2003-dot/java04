package com.example.crudapplication.controller;

import com.example.crudapplication.entity.EmployeeAttendance;
import com.example.crudapplication.service.EmployeeAttendanceService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * REST API controller exposing CRUD and filtering endpoints for employee attendance records.
 */
@RestController
@RequestMapping("/api/attendance")
public class EmployeeAttendanceController {

    private final EmployeeAttendanceService attendanceService;

    public EmployeeAttendanceController(EmployeeAttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping
    public ResponseEntity<EmployeeAttendance> createAttendance(@Valid @RequestBody EmployeeAttendance attendance) {
        EmployeeAttendance created = attendanceService.createAttendance(attendance);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<?> getAllAttendance(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false, defaultValue = "10") Integer size,
            @RequestParam(required = false, defaultValue = "desc") String sortDir) {
        if (page == null) {
            return ResponseEntity.ok(attendanceService.getAllAttendance(sortDir));
        }
        Page<EmployeeAttendance> paged = attendanceService.getAttendancePage(page, size, sortDir);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("content", paged.getContent());
        body.put("page", paged.getNumber());
        body.put("size", paged.getSize());
        body.put("totalElements", paged.getTotalElements());
        body.put("totalPages", paged.getTotalPages());
        return ResponseEntity.ok(body);
    }

    @GetMapping("/{id}")
    public ResponseEntity<EmployeeAttendance> getAttendanceById(@PathVariable Long id) {
        return ResponseEntity.ok(attendanceService.getAttendanceById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<EmployeeAttendance> updateAttendance(
            @PathVariable Long id,
            @Valid @RequestBody EmployeeAttendance attendance) {
        return ResponseEntity.ok(attendanceService.updateAttendance(id, attendance));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteAttendance(@PathVariable Long id) {
        attendanceService.deleteAttendance(id);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Employee attendance record deleted successfully");
        response.put("attendanceId", id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/search")
    public ResponseEntity<List<EmployeeAttendance>> searchAttendance(
            @RequestParam(name = "employeeName", required = false) String employeeName,
            @RequestParam(name = "query", required = false) String query) {
        String search = (employeeName != null && !employeeName.isBlank()) ? employeeName : query;
        return ResponseEntity.ok(attendanceService.searchByEmployeeNameOrId(search));
    }

    @GetMapping("/filter")
    public ResponseEntity<List<EmployeeAttendance>> filterAttendance(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String department) {
        return ResponseEntity.ok(attendanceService.filterAttendance(status, department));
    }

    @GetMapping("/date-range")
    public ResponseEntity<List<EmployeeAttendance>> getAttendanceByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(attendanceService.getAttendanceByDateRange(startDate, endDate));
    }

    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<List<EmployeeAttendance>> getAttendanceByEmployee(
            @PathVariable String employeeId,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(attendanceService.getAttendanceByEmployee(employeeId, month, year, status));
    }
}
