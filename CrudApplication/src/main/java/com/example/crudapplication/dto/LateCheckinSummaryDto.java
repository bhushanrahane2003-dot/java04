package com.example.crudapplication.dto;

import com.example.crudapplication.entity.EmployeeAttendance;

import java.util.List;

/**
 * Aggregated late check-in and early check-out monitoring view.
 */
public record LateCheckinSummaryDto(
        String officeStartTime,
        String officeEndTime,
        long totalLateCheckins,
        long totalEarlyCheckouts,
        long totalLateMinutes,
        List<EmployeeAttendance> lateRecords,
        List<EmployeeAttendance> earlyCheckoutRecords,
        List<LateEmployeeStatDto> employeeStats,
        List<MonthlyLateSummaryDto> monthlySummaries
) {
    public record MonthlyLateSummaryDto(
            String monthKey,
            String monthLabel,
            long lateCheckins,
            long earlyCheckouts,
            long totalLateMinutes
    ) {
    }
}
