package com.example.crudapplication.controller;

import com.example.crudapplication.dto.AttendanceTrendPointDto;
import com.example.crudapplication.dto.DashboardStatisticsDto;
import com.example.crudapplication.dto.LateCheckinSummaryDto;
import com.example.crudapplication.dto.LeavePolicy;
import com.example.crudapplication.service.AttendanceAnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST API controller powering the enhanced attendance dashboard and late check-in monitoring views.
 */
@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final AttendanceAnalyticsService analyticsService;

    public DashboardController(AttendanceAnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/statistics")
    public ResponseEntity<DashboardStatisticsDto> getStatistics(
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        return ResponseEntity.ok(analyticsService.getDashboardStatistics(LeavePolicy.fromParam(leavePolicy)));
    }

    @GetMapping("/attendance-trends")
    public ResponseEntity<List<AttendanceTrendPointDto>> getAttendanceTrends(
            @RequestParam(required = false, defaultValue = "7") int days) {
        return ResponseEntity.ok(analyticsService.getAttendanceTrends(days));
    }

    @GetMapping("/late-checkins")
    public ResponseEntity<LateCheckinSummaryDto> getLateCheckins(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(analyticsService.getLateCheckinSummary(month, year));
    }
}
