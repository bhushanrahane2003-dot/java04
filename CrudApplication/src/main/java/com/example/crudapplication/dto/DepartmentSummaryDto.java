package com.example.crudapplication.dto;

/**
 * Aggregated attendance metrics for a single department.
 */
public record DepartmentSummaryDto(
        String department,
        long totalEmployees,
        long totalRecords,
        long presentCount,
        long absentCount,
        long halfDayCount,
        long leaveCount,
        long wfhCount,
        long holidayCount,
        long lateCheckinCount,
        long earlyCheckoutCount,
        double totalWorkingHours,
        double averageWorkingHours,
        double attendancePercentage
) {
}
