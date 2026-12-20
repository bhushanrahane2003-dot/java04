package com.example.crudapplication.service;

import com.example.crudapplication.config.AttendanceProperties;
import com.example.crudapplication.dto.AttendanceRulesDto;
import com.example.crudapplication.dto.LeavePolicy;
import com.example.crudapplication.entity.AttendanceStatus;
import com.example.crudapplication.entity.EmployeeAttendance;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Centralizes working-hours, late check-in, early check-out, and attendance percentage calculations
 * using externalized office timing rules from {@link AttendanceProperties}.
 */
@Component
public class AttendanceCalculationHelper {

    private final AttendanceProperties properties;

    public AttendanceCalculationHelper(AttendanceProperties properties) {
        this.properties = properties;
    }

    public Double calculateWorkingHours(LocalTime checkIn, LocalTime checkOut) {
        if (checkIn == null || checkOut == null || !checkOut.isAfter(checkIn)) {
            return null;
        }
        long minutes = Duration.between(checkIn, checkOut).toMinutes();
        return roundTwoDecimals(minutes / 60.0);
    }

    public boolean isLateCheckin(LocalTime checkIn, AttendanceStatus status) {
        if (checkIn == null || status == null || status.disallowsCheckTimes() || status == AttendanceStatus.LEAVE) {
            return false;
        }
        return checkIn.isAfter(properties.getStartTime());
    }

    public long calculateLateMinutes(LocalTime checkIn, AttendanceStatus status) {
        if (!isLateCheckin(checkIn, status)) {
            return 0L;
        }
        return Duration.between(properties.getStartTime(), checkIn).toMinutes();
    }

    public boolean isEarlyCheckout(LocalTime checkOut, AttendanceStatus status) {
        if (checkOut == null || status == null || status.disallowsCheckTimes()
                || status == AttendanceStatus.LEAVE || status == AttendanceStatus.HALF_DAY) {
            return false;
        }
        return checkOut.isBefore(properties.getEndTime());
    }

    public long calculateEarlyCheckoutMinutes(LocalTime checkOut, AttendanceStatus status) {
        if (!isEarlyCheckout(checkOut, status)) {
            return 0L;
        }
        return Duration.between(checkOut, properties.getEndTime()).toMinutes();
    }

    public double expectedHoursForStatus(AttendanceStatus status) {
        if (status == null) {
            return 0.0;
        }
        return switch (status) {
            case PRESENT, WORK_FROM_HOME -> properties.getExpectedWorkingHours();
            case HALF_DAY -> properties.getHalfDayExpectedHours();
            case ABSENT, LEAVE, HOLIDAY -> 0.0;
        };
    }

    public void applyCalculations(EmployeeAttendance attendance) {
        Double hours = calculateWorkingHours(attendance.getCheckInTime(), attendance.getCheckOutTime());
        attendance.setTotalWorkingHours(hours);
        attendance.setLateCheckin(isLateCheckin(attendance.getCheckInTime(), attendance.getAttendanceStatus()));
        attendance.setEarlyCheckout(isEarlyCheckout(attendance.getCheckOutTime(), attendance.getAttendanceStatus()));
        enrichTransientMetrics(attendance);
    }

    public void enrichTransientMetrics(EmployeeAttendance attendance) {
        if (attendance == null) {
            return;
        }
        if (attendance.getTotalWorkingHours() == null
                && attendance.getCheckInTime() != null
                && attendance.getCheckOutTime() != null
                && attendance.getCheckOutTime().isAfter(attendance.getCheckInTime())) {
            attendance.setTotalWorkingHours(
                    calculateWorkingHours(attendance.getCheckInTime(), attendance.getCheckOutTime())
            );
        }
        attendance.setLateMinutes(calculateLateMinutes(attendance.getCheckInTime(), attendance.getAttendanceStatus()));
        attendance.setEarlyCheckoutMinutes(
                calculateEarlyCheckoutMinutes(attendance.getCheckOutTime(), attendance.getAttendanceStatus())
        );
        double expected = expectedHoursForStatus(attendance.getAttendanceStatus());
        attendance.setExpectedWorkingHours(expected);

        Double actual = attendance.getTotalWorkingHours();
        boolean underworked = expected > 0.0
                && attendance.getAttendanceStatus().isWorkingStatus()
                && (actual == null || actual < expected);
        attendance.setUnderworked(underworked);
    }

    public Set<LocalDate> collectHolidayDates(Collection<EmployeeAttendance> records) {
        Set<LocalDate> holidays = new HashSet<>(properties.getPublicHolidays());
        if (records != null) {
            for (EmployeeAttendance r : records) {
                if (r.getAttendanceStatus() == AttendanceStatus.HOLIDAY && r.getAttendanceDate() != null) {
                    holidays.add(r.getAttendanceDate());
                }
            }
        }
        return holidays;
    }

    public long countWorkingDays(LocalDate startDate, LocalDate endDate, Set<LocalDate> holidayDates) {
        if (startDate == null || endDate == null || endDate.isBefore(startDate)) {
            return 0L;
        }
        long count = 0L;
        LocalDate cursor = startDate;
        while (!cursor.isAfter(endDate)) {
            boolean isWeeklyOff = properties.isWeeklyOff(cursor);
            boolean isHoliday = holidayDates != null && holidayDates.contains(cursor);
            if (!isWeeklyOff && !isHoliday) {
                count++;
            }
            cursor = cursor.plusDays(1);
        }
        return count;
    }

    public double sumPresentEquivalentDays(Collection<EmployeeAttendance> records) {
        double total = 0.0;
        if (records != null) {
            for (EmployeeAttendance record : records) {
                if (record.getAttendanceStatus() != null) {
                    total += record.getAttendanceStatus().getAttendanceCredit();
                }
            }
        }
        return roundTwoDecimals(total);
    }

    public double calculateEffectiveWorkingDays(
            long workingDaysInPeriod,
            long leaveDaysCount,
            LeavePolicy leavePolicy) {
        double base = Math.max(0L, workingDaysInPeriod);
        if (leavePolicy == LeavePolicy.EXCLUDE) {
            return Math.max(0.0, base - leaveDaysCount);
        }
        return base;
    }

    public double calculateAttendancePercentage(double presentEquivalentDays, double effectiveWorkingDays) {
        if (effectiveWorkingDays <= 0.0) {
            return 0.0;
        }
        double pct = (presentEquivalentDays / effectiveWorkingDays) * 100.0;
        return Math.min(100.0, roundTwoDecimals(pct));
    }

    public AttendanceRulesDto buildRulesDto() {
        return new AttendanceRulesDto(
                properties.getStartTime().toString(),
                properties.getEndTime().toString(),
                properties.getExpectedWorkingHours(),
                properties.getHalfDayExpectedHours(),
                properties.getWeeklyOff().name(),
                List.copyOf(properties.getPublicHolidays()),
                "Attendance Percentage = (Present Equivalent Days / Total Working Days) × 100; "
                        + "Present & WFH = 1.0, Half-Day = 0.5, Sundays & Public Holidays excluded; "
                        + "Leave handled per selected LeavePolicy."
        );
    }

    public double roundTwoDecimals(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
