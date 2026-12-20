package com.example.crudapplication.dto;

import java.util.List;

/**
 * Comprehensive dashboard statistics combining overall counts, today's overview,
 * monthly summary, and department-wise breakdowns.
 */
public record DashboardStatisticsDto(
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
        long underworkedCount,
        double totalWorkingHours,
        double averageWorkingHours,
        DailySummaryDto todayOverview,
        MonthlySummaryDto monthlySummary,
        List<DepartmentSummaryDto> departmentSummaries,
        AttendanceRulesDto rules
) {
}
