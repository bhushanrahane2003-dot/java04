package com.example.crudapplication.dto;

import com.example.crudapplication.entity.EmployeeAttendance;

import java.time.LocalDate;
import java.util.List;

/**
 * Complete employee-wise attendance statistics and filtered daily records.
 */
public record EmployeeAttendanceSummaryDto(
        String employeeId,
        String employeeName,
        String department,
        Integer month,
        Integer year,
        LocalDate startDate,
        LocalDate endDate,
        long totalWorkingDays,
        double effectiveWorkingDays,
        double presentEquivalentDays,
        long totalPresentDays,
        long totalAbsentDays,
        long totalHalfDays,
        long totalLeaveDays,
        long totalWorkFromHomeDays,
        long totalHolidayDays,
        long lateCheckinCount,
        long earlyCheckoutCount,
        long totalLateMinutes,
        long underworkedDays,
        double totalWorkingHours,
        double averageWorkingHours,
        double attendancePercentage,
        LeavePolicy leavePolicy,
        String calculationFormula,
        List<EmployeeAttendance> records
) {
}
