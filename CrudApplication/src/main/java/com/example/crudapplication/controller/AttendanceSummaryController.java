package com.example.crudapplication.controller;

import com.example.crudapplication.dto.DailySummaryDto;
import com.example.crudapplication.dto.EmployeeAttendanceSummaryDto;
import com.example.crudapplication.dto.LeavePolicy;
import com.example.crudapplication.dto.MonthlySummaryDto;
import com.example.crudapplication.service.AttendanceAnalyticsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * REST endpoints exposing daily, monthly, and employee-wise attendance summaries.
 */
@RestController
@RequestMapping("/api/attendance/summary")
public class AttendanceSummaryController {

    private final AttendanceAnalyticsService analyticsService;

    public AttendanceSummaryController(AttendanceAnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/daily")
    public ResponseEntity<DailySummaryDto> getDailySummary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(analyticsService.getDailySummary(date));
    }

    @GetMapping("/monthly")
    public ResponseEntity<MonthlySummaryDto> getMonthlySummary(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        LocalDate now = LocalDate.now();
        int m = month != null ? month : now.getMonthValue();
        int y = year != null ? year : now.getYear();
        return ResponseEntity.ok(analyticsService.getMonthlySummary(m, y, LeavePolicy.fromParam(leavePolicy)));
    }

    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<EmployeeAttendanceSummaryDto> getEmployeeSummary(
            @PathVariable String employeeId,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String status,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        return ResponseEntity.ok(analyticsService.getEmployeeSummary(
                employeeId, month, year, status, LeavePolicy.fromParam(leavePolicy)));
    }
}
