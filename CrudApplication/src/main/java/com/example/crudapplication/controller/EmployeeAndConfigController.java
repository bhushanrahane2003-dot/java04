package com.example.crudapplication.controller;

import com.example.crudapplication.dto.AttendanceRulesDto;
import com.example.crudapplication.entity.Employee;
import com.example.crudapplication.service.AttendanceCalculationHelper;
import com.example.crudapplication.service.EmployeeAttendanceService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Exposes employee master directory and configured attendance rule settings.
 */
@RestController
@RequestMapping("/api")
public class EmployeeAndConfigController {

    private final EmployeeAttendanceService attendanceService;
    private final AttendanceCalculationHelper calculationHelper;

    public EmployeeAndConfigController(
            EmployeeAttendanceService attendanceService,
            AttendanceCalculationHelper calculationHelper) {
        this.attendanceService = attendanceService;
        this.calculationHelper = calculationHelper;
    }

    @GetMapping("/employees")
    public ResponseEntity<List<Employee>> getEmployees() {
        return ResponseEntity.ok(attendanceService.getAllEmployees());
    }

    @GetMapping("/config/attendance-rules")
    public ResponseEntity<AttendanceRulesDto> getAttendanceRules() {
        return ResponseEntity.ok(calculationHelper.buildRulesDto());
    }
}
