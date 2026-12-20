package com.example.crudapplication.service;

import com.example.crudapplication.config.AttendanceProperties;
import com.example.crudapplication.dto.AttendanceTrendPointDto;
import com.example.crudapplication.dto.DailySummaryDto;
import com.example.crudapplication.dto.DashboardStatisticsDto;
import com.example.crudapplication.dto.DepartmentSummaryDto;
import com.example.crudapplication.dto.EmployeeAttendanceSummaryDto;
import com.example.crudapplication.dto.LateCheckinSummaryDto;
import com.example.crudapplication.dto.LateEmployeeStatDto;
import com.example.crudapplication.dto.LeavePolicy;
import com.example.crudapplication.dto.MonthlySummaryDto;
import com.example.crudapplication.entity.AttendanceStatus;
import com.example.crudapplication.entity.Employee;
import com.example.crudapplication.entity.EmployeeAttendance;
import com.example.crudapplication.exception.ResourceNotFoundException;
import com.example.crudapplication.repository.EmployeeAttendanceRepository;
import com.example.crudapplication.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Provides dashboard KPIs, attendance trends, late check-in/early check-out analytics,
 * and daily/monthly/employee summaries derived from PostgreSQL attendance records.
 */
@Service
@Transactional(readOnly = true)
public class AttendanceAnalyticsService {

    private static final DateTimeFormatter SHORT_DATE_FMT = DateTimeFormatter.ofPattern("MMM dd");

    private final EmployeeAttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final EmployeeAttendanceService attendanceService;
    private final AttendanceCalculationHelper calculationHelper;
    private final AttendanceProperties properties;

    public AttendanceAnalyticsService(
            EmployeeAttendanceRepository attendanceRepository,
            EmployeeRepository employeeRepository,
            EmployeeAttendanceService attendanceService,
            AttendanceCalculationHelper calculationHelper,
            AttendanceProperties properties) {
        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
        this.attendanceService = attendanceService;
        this.calculationHelper = calculationHelper;
        this.properties = properties;
    }

    public DashboardStatisticsDto getDashboardStatistics(LeavePolicy leavePolicy) {
        List<EmployeeAttendance> allRecords = attendanceService.getAllAttendance();
        List<Employee> employees = employeeRepository.findAll();
        long uniqueEmployeeCount = Math.max(
                employees.size(),
                allRecords.stream().map(EmployeeAttendance::getEmployeeId).distinct().count()
        );

        StatusCounts counts = countStatuses(allRecords);
        WorkingHoursSummary hoursSummary = summarizeWorkingHours(allRecords);

        LocalDate today = LocalDate.now();
        DailySummaryDto todayOverview = getDailySummary(today);
        MonthlySummaryDto monthlySummary = getMonthlySummary(today.getMonthValue(), today.getYear(), leavePolicy);

        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = today.withDayOfMonth(today.lengthOfMonth());
        List<DepartmentSummaryDto> departmentSummaries = buildDepartmentSummaries(
                allRecords, monthStart, monthEnd, leavePolicy
        );

        return new DashboardStatisticsDto(
                uniqueEmployeeCount,
                allRecords.size(),
                counts.present,
                counts.absent,
                counts.halfDay,
                counts.leave,
                counts.wfh,
                counts.holiday,
                counts.lateCheckin,
                counts.earlyCheckout,
                hoursSummary.underworkedCount,
                hoursSummary.totalHours,
                hoursSummary.averageHours,
                todayOverview,
                monthlySummary,
                departmentSummaries,
                calculationHelper.buildRulesDto()
        );
    }

    public List<AttendanceTrendPointDto> getAttendanceTrends(int days) {
        int safeDays = (days == 30) ? 30 : 7;
        LocalDate endDate = LocalDate.now();
        LocalDate startDate = endDate.minusDays(safeDays - 1L);

        List<EmployeeAttendance> rangeRecords = attendanceService.getAttendanceByDateRange(startDate, endDate);
        Map<LocalDate, List<EmployeeAttendance>> byDate = rangeRecords.stream()
                .collect(Collectors.groupingBy(EmployeeAttendance::getAttendanceDate));

        List<AttendanceTrendPointDto> series = new ArrayList<>(safeDays);
        LocalDate cursor = startDate;
        while (!cursor.isAfter(endDate)) {
            List<EmployeeAttendance> dayRecords = byDate.getOrDefault(cursor, List.of());
            StatusCounts counts = countStatuses(dayRecords);
            WorkingHoursSummary hours = summarizeWorkingHours(dayRecords);

            series.add(new AttendanceTrendPointDto(
                    cursor,
                    cursor.format(SHORT_DATE_FMT),
                    counts.present,
                    counts.absent,
                    counts.halfDay,
                    counts.leave,
                    counts.wfh,
                    counts.holiday,
                    counts.lateCheckin,
                    dayRecords.size(),
                    hours.averageHours
            ));
            cursor = cursor.plusDays(1);
        }
        return series;
    }

    public DailySummaryDto getDailySummary(LocalDate targetDate) {
        LocalDate date = targetDate != null ? targetDate : LocalDate.now();
        List<EmployeeAttendance> dayRecords = attendanceRepository.findByAttendanceDateOrderByEmployeeNameAsc(date);
        dayRecords.forEach(calculationHelper::enrichTransientMetrics);

        StatusCounts counts = countStatuses(dayRecords);
        WorkingHoursSummary hours = summarizeWorkingHours(dayRecords);
        long totalRecords = dayRecords.size();
        long uniqueEmployees = dayRecords.stream().map(EmployeeAttendance::getEmployeeId).distinct().count();

        double presentEq = counts.present + counts.wfh + (counts.halfDay * 0.5);
        double presentPct = totalRecords > 0
                ? calculationHelper.roundTwoDecimals((presentEq / totalRecords) * 100.0)
                : 0.0;
        double absentPct = totalRecords > 0
                ? calculationHelper.roundTwoDecimals((counts.absent / (double) totalRecords) * 100.0)
                : 0.0;

        return new DailySummaryDto(
                date,
                date.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                uniqueEmployees,
                totalRecords,
                counts.present,
                counts.absent,
                counts.halfDay,
                counts.leave,
                counts.wfh,
                counts.holiday,
                counts.lateCheckin,
                counts.earlyCheckout,
                presentPct,
                absentPct,
                hours.totalHours,
                hours.averageHours
        );
    }

    public MonthlySummaryDto getMonthlySummary(int month, int year, LeavePolicy leavePolicy) {
        attendanceService.validateMonthAndYear(month, year);
        YearMonth ym = YearMonth.of(year, month);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        List<EmployeeAttendance> records = attendanceService.getAttendanceByDateRange(start, end);
        StatusCounts counts = countStatuses(records);
        WorkingHoursSummary hours = summarizeWorkingHours(records);

        Set<LocalDate> holidays = calculationHelper.collectHolidayDates(records);
        long workingDaysInMonth = calculationHelper.countWorkingDays(start, end, holidays);

        long uniqueEmployees = records.stream().map(EmployeeAttendance::getEmployeeId).distinct().count();
        long totalEmployeeWorkingSlots = workingDaysInMonth * Math.max(1L, uniqueEmployees);
        double effectiveSlots = calculationHelper.calculateEffectiveWorkingDays(
                totalEmployeeWorkingSlots, counts.leave, leavePolicy
        );
        double presentEquivalent = calculationHelper.sumPresentEquivalentDays(records);
        double attendancePct = records.isEmpty()
                ? 0.0
                : calculationHelper.calculateAttendancePercentage(presentEquivalent, effectiveSlots);

        String monthLabel = ym.getMonth().getDisplayName(TextStyle.FULL, Locale.ENGLISH) + " " + year;

        return new MonthlySummaryDto(
                month,
                year,
                monthLabel,
                start,
                end,
                workingDaysInMonth,
                effectiveSlots,
                uniqueEmployees,
                records.size(),
                counts.present,
                counts.absent,
                counts.halfDay,
                counts.leave,
                counts.wfh,
                counts.holiday,
                counts.lateCheckin,
                counts.earlyCheckout,
                hours.underworkedCount,
                hours.totalHours,
                hours.averageHours,
                attendancePct,
                leavePolicy
        );
    }

    public EmployeeAttendanceSummaryDto getEmployeeSummary(
            String employeeId,
            Integer month,
            Integer year,
            String statusFilter,
            LeavePolicy leavePolicy) {
        String normalizedId = employeeId == null ? "" : employeeId.trim().toUpperCase();
        Employee employee = employeeRepository.findById(normalizedId).orElse(null);

        List<EmployeeAttendance> allEmployeeRecords = attendanceService.getAttendanceByEmployee(
                normalizedId, month, year, null
        );
        if (employee == null && allEmployeeRecords.isEmpty()) {
            throw new ResourceNotFoundException("No employee or attendance records found for ID: " + normalizedId);
        }

        String empName = employee != null
                ? employee.getEmployeeName()
                : allEmployeeRecords.get(0).getEmployeeName();
        String dept = employee != null
                ? employee.getDepartment()
                : allEmployeeRecords.get(0).getDepartment();

        LocalDate periodStart;
        LocalDate periodEnd;
        if (month != null && year != null) {
            attendanceService.validateMonthAndYear(month, year);
            YearMonth ym = YearMonth.of(year, month);
            periodStart = ym.atDay(1);
            periodEnd = ym.atEndOfMonth();
        } else if (!allEmployeeRecords.isEmpty()) {
            periodStart = allEmployeeRecords.stream()
                    .map(EmployeeAttendance::getAttendanceDate)
                    .min(LocalDate::compareTo)
                    .orElse(LocalDate.now());
            periodEnd = allEmployeeRecords.stream()
                    .map(EmployeeAttendance::getAttendanceDate)
                    .max(LocalDate::compareTo)
                    .orElse(LocalDate.now());
        } else {
            LocalDate today = LocalDate.now();
            periodStart = today.withDayOfMonth(1);
            periodEnd = today.withDayOfMonth(today.lengthOfMonth());
        }

        StatusCounts counts = countStatuses(allEmployeeRecords);
        WorkingHoursSummary hours = summarizeWorkingHours(allEmployeeRecords);

        Set<LocalDate> holidays = calculationHelper.collectHolidayDates(allEmployeeRecords);
        long workingDays = calculationHelper.countWorkingDays(periodStart, periodEnd, holidays);
        double effectiveWorkingDays = calculationHelper.calculateEffectiveWorkingDays(
                workingDays, counts.leave, leavePolicy
        );
        double presentEquivalent = calculationHelper.sumPresentEquivalentDays(allEmployeeRecords);
        double attendancePercentage = allEmployeeRecords.isEmpty()
                ? 0.0
                : calculationHelper.calculateAttendancePercentage(presentEquivalent, effectiveWorkingDays);

        List<EmployeeAttendance> displayRecords = (statusFilter != null && !statusFilter.isBlank()
                && !"All".equalsIgnoreCase(statusFilter.trim()))
                ? attendanceService.getAttendanceByEmployee(normalizedId, month, year, statusFilter)
                : allEmployeeRecords;

        String formulaNote = String.format(
                "Attendance %% = (%.1f present-equivalent days / %.1f working days) × 100 [Leave policy: %s]",
                presentEquivalent, effectiveWorkingDays, leavePolicy.name()
        );

        return new EmployeeAttendanceSummaryDto(
                normalizedId,
                empName,
                dept,
                month,
                year,
                periodStart,
                periodEnd,
                workingDays,
                effectiveWorkingDays,
                presentEquivalent,
                counts.present,
                counts.absent,
                counts.halfDay,
                counts.leave,
                counts.wfh,
                counts.holiday,
                counts.lateCheckin,
                counts.earlyCheckout,
                hours.totalLateMinutes,
                hours.underworkedCount,
                hours.totalHours,
                hours.averageHours,
                attendancePercentage,
                leavePolicy,
                formulaNote,
                displayRecords
        );
    }

    public LateCheckinSummaryDto getLateCheckinSummary(Integer month, Integer year) {
        List<EmployeeAttendance> records;
        if (month != null && year != null) {
            attendanceService.validateMonthAndYear(month, year);
            YearMonth ym = YearMonth.of(year, month);
            records = attendanceService.getAttendanceByDateRange(ym.atDay(1), ym.atEndOfMonth());
        } else {
            records = attendanceService.getAllAttendance();
        }

        List<EmployeeAttendance> lateRecords = records.stream()
                .filter(EmployeeAttendance::isLateCheckin)
                .toList();
        List<EmployeeAttendance> earlyRecords = records.stream()
                .filter(EmployeeAttendance::isEarlyCheckout)
                .toList();

        long totalLateMinutes = lateRecords.stream()
                .mapToLong(EmployeeAttendance::getLateMinutes)
                .sum();

        Map<String, List<EmployeeAttendance>> byEmployee = records.stream()
                .filter(r -> r.isLateCheckin() || r.isEarlyCheckout())
                .collect(Collectors.groupingBy(EmployeeAttendance::getEmployeeId, LinkedHashMap::new, Collectors.toList()));

        List<LateEmployeeStatDto> employeeStats = new ArrayList<>();
        for (Map.Entry<String, List<EmployeeAttendance>> entry : byEmployee.entrySet()) {
            List<EmployeeAttendance> empRecords = entry.getValue();
            EmployeeAttendance first = empRecords.get(0);
            long lateCount = empRecords.stream().filter(EmployeeAttendance::isLateCheckin).count();
            long empLateMins = empRecords.stream().mapToLong(EmployeeAttendance::getLateMinutes).sum();
            long earlyCount = empRecords.stream().filter(EmployeeAttendance::isEarlyCheckout).count();
            long empEarlyMins = empRecords.stream().mapToLong(EmployeeAttendance::getEarlyCheckoutMinutes).sum();

            employeeStats.add(new LateEmployeeStatDto(
                    entry.getKey(),
                    first.getEmployeeName(),
                    first.getDepartment(),
                    lateCount,
                    empLateMins,
                    earlyCount,
                    empEarlyMins
            ));
        }
        employeeStats.sort(Comparator.comparingLong(LateEmployeeStatDto::totalLateMinutes).reversed());

        // Always compute monthly late summaries across all records for trend visibility.
        List<EmployeeAttendance> allRecords = (month != null && year != null)
                ? attendanceService.getAllAttendance()
                : records;
        Map<YearMonth, List<EmployeeAttendance>> byMonth = allRecords.stream()
                .filter(r -> r.getAttendanceDate() != null)
                .collect(Collectors.groupingBy(r -> YearMonth.from(r.getAttendanceDate())));

        List<LateCheckinSummaryDto.MonthlyLateSummaryDto> monthlySummaries = byMonth.entrySet().stream()
                .sorted(Map.Entry.<YearMonth, List<EmployeeAttendance>>comparingByKey().reversed())
                .map(entry -> {
                    YearMonth ym = entry.getKey();
                    List<EmployeeAttendance> mRecords = entry.getValue();
                    long lateCount = mRecords.stream().filter(EmployeeAttendance::isLateCheckin).count();
                    long earlyCount = mRecords.stream().filter(EmployeeAttendance::isEarlyCheckout).count();
                    long lateMins = mRecords.stream().mapToLong(EmployeeAttendance::getLateMinutes).sum();
                    String label = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + ym.getYear();
                    return new LateCheckinSummaryDto.MonthlyLateSummaryDto(
                            ym.toString(),
                            label,
                            lateCount,
                            earlyCount,
                            lateMins
                    );
                })
                .toList();

        return new LateCheckinSummaryDto(
                properties.getStartTime().toString(),
                properties.getEndTime().toString(),
                lateRecords.size(),
                earlyRecords.size(),
                totalLateMinutes,
                lateRecords,
                earlyRecords,
                employeeStats,
                monthlySummaries
        );
    }

    public List<DepartmentSummaryDto> buildDepartmentSummaries(
            List<EmployeeAttendance> records,
            LocalDate startDate,
            LocalDate endDate,
            LeavePolicy leavePolicy) {
        if (records == null || records.isEmpty()) {
            return List.of();
        }
        Set<LocalDate> holidays = calculationHelper.collectHolidayDates(records);
        long workingDays = calculationHelper.countWorkingDays(startDate, endDate, holidays);

        Map<String, List<EmployeeAttendance>> byDept = records.stream()
                .collect(Collectors.groupingBy(
                        r -> r.getDepartment() == null || r.getDepartment().isBlank() ? "Unassigned" : r.getDepartment(),
                        LinkedHashMap::new,
                        Collectors.toList()
                ));

        List<DepartmentSummaryDto> summaries = new ArrayList<>();
        for (Map.Entry<String, List<EmployeeAttendance>> entry : byDept.entrySet()) {
            List<EmployeeAttendance> deptRecords = entry.getValue();
            long uniqueEmps = deptRecords.stream().map(EmployeeAttendance::getEmployeeId).distinct().count();
            StatusCounts counts = countStatuses(deptRecords);
            WorkingHoursSummary hours = summarizeWorkingHours(deptRecords);

            List<EmployeeAttendance> periodRecords = deptRecords.stream()
                    .filter(r -> r.getAttendanceDate() != null
                            && !r.getAttendanceDate().isBefore(startDate)
                            && !r.getAttendanceDate().isAfter(endDate))
                    .toList();
            double pct = 0.0;
            if (!periodRecords.isEmpty()) {
                long periodEmps = periodRecords.stream().map(EmployeeAttendance::getEmployeeId).distinct().count();
                long periodLeave = periodRecords.stream()
                        .filter(r -> r.getAttendanceStatus() == AttendanceStatus.LEAVE)
                        .count();
                double effectiveSlots = calculationHelper.calculateEffectiveWorkingDays(
                        workingDays * Math.max(1L, periodEmps), periodLeave, leavePolicy
                );
                pct = calculationHelper.calculateAttendancePercentage(
                        calculationHelper.sumPresentEquivalentDays(periodRecords),
                        effectiveSlots
                );
            }

            summaries.add(new DepartmentSummaryDto(
                    entry.getKey(),
                    uniqueEmps,
                    deptRecords.size(),
                    counts.present,
                    counts.absent,
                    counts.halfDay,
                    counts.leave,
                    counts.wfh,
                    counts.holiday,
                    counts.lateCheckin,
                    counts.earlyCheckout,
                    hours.totalHours,
                    hours.averageHours,
                    pct
            ));
        }
        summaries.sort(Comparator.comparing(DepartmentSummaryDto::department));
        return summaries;
    }

    public StatusCounts countStatuses(List<EmployeeAttendance> records) {
        StatusCounts counts = new StatusCounts();
        if (records == null) {
            return counts;
        }
        for (EmployeeAttendance r : records) {
            if (r.getAttendanceStatus() != null) {
                switch (r.getAttendanceStatus()) {
                    case PRESENT -> counts.present++;
                    case ABSENT -> counts.absent++;
                    case HALF_DAY -> counts.halfDay++;
                    case LEAVE -> counts.leave++;
                    case WORK_FROM_HOME -> counts.wfh++;
                    case HOLIDAY -> counts.holiday++;
                }
            }
            if (r.isLateCheckin()) {
                counts.lateCheckin++;
            }
            if (r.isEarlyCheckout()) {
                counts.earlyCheckout++;
            }
        }
        return counts;
    }

    public WorkingHoursSummary summarizeWorkingHours(List<EmployeeAttendance> records) {
        double total = 0.0;
        int counted = 0;
        long underworked = 0;
        long lateMins = 0;
        if (records != null) {
            for (EmployeeAttendance r : records) {
                if (r.getTotalWorkingHours() != null) {
                    total += r.getTotalWorkingHours();
                    counted++;
                }
                if (r.isUnderworked()) {
                    underworked++;
                }
                lateMins += r.getLateMinutes();
            }
        }
        double roundedTotal = calculationHelper.roundTwoDecimals(total);
        double average = counted > 0 ? calculationHelper.roundTwoDecimals(total / counted) : 0.0;
        return new WorkingHoursSummary(roundedTotal, average, underworked, lateMins);
    }

    public static class StatusCounts {
        public long present;
        public long absent;
        public long halfDay;
        public long leave;
        public long wfh;
        public long holiday;
        public long lateCheckin;
        public long earlyCheckout;
    }

    public record WorkingHoursSummary(
            double totalHours,
            double averageHours,
            long underworkedCount,
            long totalLateMinutes
    ) {
    }
}
