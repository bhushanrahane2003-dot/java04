package com.example.crudapplication.service;

import com.example.crudapplication.dto.DepartmentSummaryDto;
import com.example.crudapplication.dto.EmployeeAttendanceSummaryDto;
import com.example.crudapplication.dto.LeavePolicy;
import com.example.crudapplication.dto.ReportResponseDto;
import com.example.crudapplication.entity.EmployeeAttendance;
import com.example.crudapplication.exception.BusinessRuleException;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Generates all 9 attendance report types and exports them to CSV and PDF.
 */
@Service
@Transactional(readOnly = true)
public class AttendanceReportService {

    private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final EmployeeAttendanceService attendanceService;
    private final AttendanceAnalyticsService analyticsService;
    private final AttendanceCalculationHelper calculationHelper;

    public AttendanceReportService(
            EmployeeAttendanceService attendanceService,
            AttendanceAnalyticsService analyticsService,
            AttendanceCalculationHelper calculationHelper) {
        this.attendanceService = attendanceService;
        this.analyticsService = analyticsService;
        this.calculationHelper = calculationHelper;
    }

    public ReportResponseDto generateReport(
            String reportType,
            LocalDate date,
            LocalDate startDate,
            LocalDate endDate,
            Integer month,
            Integer year,
            String employeeId,
            LeavePolicy leavePolicy) {
        String normalizedType = reportType == null ? "monthly" : reportType.trim().toLowerCase();
        LeavePolicy policy = leavePolicy != null ? leavePolicy : LeavePolicy.EXCLUDE;

        return switch (normalizedType) {
            case "daily" -> buildDailyReport(date, employeeId, policy);
            case "weekly" -> buildWeeklyReport(startDate != null ? startDate : date, employeeId, policy);
            case "monthly" -> buildMonthlyReport(month, year, employeeId, policy);
            case "employee-wise" -> buildEmployeeWiseReport(startDate, endDate, employeeId, policy);
            case "department-wise" -> buildDepartmentWiseReport(startDate, endDate, policy);
            case "late-checkins" -> buildLateCheckinReport(startDate, endDate, employeeId, policy);
            case "early-checkouts" -> buildEarlyCheckoutReport(startDate, endDate, employeeId, policy);
            case "working-hours" -> buildWorkingHoursReport(startDate, endDate, month, year, employeeId, policy);
            case "attendance-percentage" -> buildAttendancePercentageReport(startDate, endDate, month, year, employeeId, policy);
            default -> throw new BusinessRuleException("Unsupported report type: " + reportType);
        };
    }

    private ReportResponseDto buildDailyReport(LocalDate date, String employeeId, LeavePolicy policy) {
        LocalDate target = date != null ? date : LocalDate.now();
        List<EmployeeAttendance> records = filterEmployee(
                attendanceService.getAttendanceByDateRange(target, target), employeeId
        );
        return buildRecordListReport(
                "daily",
                "Daily Attendance Report (" + target + ")",
                target,
                target,
                policy,
                records
        );
    }

    private ReportResponseDto buildWeeklyReport(LocalDate anchorStart, String employeeId, LeavePolicy policy) {
        LocalDate end = anchorStart != null ? anchorStart.plusDays(6) : LocalDate.now();
        LocalDate start = anchorStart != null ? anchorStart : end.minusDays(6);
        List<EmployeeAttendance> records = filterEmployee(
                attendanceService.getAttendanceByDateRange(start, end), employeeId
        );
        return buildRecordListReport(
                "weekly",
                "Weekly Attendance Report (" + start + " to " + end + ")",
                start,
                end,
                policy,
                records
        );
    }

    private ReportResponseDto buildMonthlyReport(
            Integer month,
            Integer year,
            String employeeId,
            LeavePolicy policy) {
        LocalDate now = LocalDate.now();
        int m = month != null ? month : now.getMonthValue();
        int y = year != null ? year : now.getYear();
        attendanceService.validateMonthAndYear(m, y);
        YearMonth ym = YearMonth.of(y, m);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        List<EmployeeAttendance> records = filterEmployee(
                attendanceService.getAttendanceByDateRange(start, end), employeeId
        );
        return buildRecordListReport(
                "monthly",
                "Monthly Attendance Report (" + ym + ")",
                start,
                end,
                policy,
                records
        );
    }

    private ReportResponseDto buildLateCheckinReport(
            LocalDate startDate,
            LocalDate endDate,
            String employeeId,
            LeavePolicy policy) {
        DateRange range = resolveRange(startDate, endDate, null, null);
        List<EmployeeAttendance> records = filterEmployee(
                attendanceService.getAttendanceByDateRange(range.start(), range.end()), employeeId
        ).stream().filter(EmployeeAttendance::isLateCheckin).toList();

        return buildRecordListReport(
                "late-checkins",
                "Late Check-in Report (" + range.start() + " to " + range.end() + ")",
                range.start(),
                range.end(),
                policy,
                records
        );
    }

    private ReportResponseDto buildEarlyCheckoutReport(
            LocalDate startDate,
            LocalDate endDate,
            String employeeId,
            LeavePolicy policy) {
        DateRange range = resolveRange(startDate, endDate, null, null);
        List<EmployeeAttendance> records = filterEmployee(
                attendanceService.getAttendanceByDateRange(range.start(), range.end()), employeeId
        ).stream().filter(EmployeeAttendance::isEarlyCheckout).toList();

        return buildRecordListReport(
                "early-checkouts",
                "Early Check-out Report (" + range.start() + " to " + range.end() + ")",
                range.start(),
                range.end(),
                policy,
                records
        );
    }

    private ReportResponseDto buildEmployeeWiseReport(
            LocalDate startDate,
            LocalDate endDate,
            String employeeId,
            LeavePolicy policy) {
        DateRange range = resolveRange(startDate, endDate, null, null);
        return buildEmployeeAggregatedReport(
                "employee-wise",
                "Employee-wise Attendance Report (" + range.start() + " to " + range.end() + ")",
                range.start(),
                range.end(),
                employeeId,
                policy
        );
    }

    private ReportResponseDto buildWorkingHoursReport(
            LocalDate startDate,
            LocalDate endDate,
            Integer month,
            Integer year,
            String employeeId,
            LeavePolicy policy) {
        DateRange range = resolveRange(startDate, endDate, month, year);
        List<EmployeeAttendance> records = filterEmployee(
                attendanceService.getAttendanceByDateRange(range.start(), range.end()), employeeId
        );
        Map<String, List<EmployeeAttendance>> byEmp = groupByEmployee(records);

        List<String> columns = List.of(
                "Employee ID", "Employee Name", "Department", "Days Recorded",
                "Total Working Hours", "Average Working Hours", "Underworked Days", "Late Minutes"
        );

        List<Map<String, Object>> rows = new ArrayList<>();
        double grandTotalHours = 0.0;
        for (Map.Entry<String, List<EmployeeAttendance>> entry : byEmp.entrySet()) {
            List<EmployeeAttendance> empRecords = entry.getValue();
            EmployeeAttendance first = empRecords.get(0);
            AttendanceAnalyticsService.WorkingHoursSummary hrs = analyticsService.summarizeWorkingHours(empRecords);
            grandTotalHours += hrs.totalHours();

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("Employee ID", entry.getKey());
            row.put("Employee Name", first.getEmployeeName());
            row.put("Department", first.getDepartment());
            row.put("Days Recorded", empRecords.size());
            row.put("Total Working Hours", hrs.totalHours());
            row.put("Average Working Hours", hrs.averageHours());
            row.put("Underworked Days", hrs.underworkedCount());
            row.put("Late Minutes", hrs.totalLateMinutes());
            rows.add(row);
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("employeesCount", rows.size());
        summary.put("totalRecords", records.size());
        summary.put("totalWorkingHours", calculationHelper.roundTwoDecimals(grandTotalHours));

        return new ReportResponseDto(
                "working-hours",
                "Monthly Working Hours Report (" + range.start() + " to " + range.end() + ")",
                LocalDateTime.now(),
                range.start(),
                range.end(),
                policy,
                summary,
                columns,
                rows
        );
    }

    private ReportResponseDto buildAttendancePercentageReport(
            LocalDate startDate,
            LocalDate endDate,
            Integer month,
            Integer year,
            String employeeId,
            LeavePolicy policy) {
        DateRange range = resolveRange(startDate, endDate, month, year);
        return buildEmployeeAggregatedReport(
                "attendance-percentage",
                "Employee Attendance Percentage Report (" + range.start() + " to " + range.end() + ")",
                range.start(),
                range.end(),
                employeeId,
                policy
        );
    }

    private ReportResponseDto buildDepartmentWiseReport(
            LocalDate startDate,
            LocalDate endDate,
            LeavePolicy policy) {
        DateRange range = resolveRange(startDate, endDate, null, null);
        List<EmployeeAttendance> records = attendanceService.getAttendanceByDateRange(range.start(), range.end());
        List<DepartmentSummaryDto> depts = analyticsService.buildDepartmentSummaries(
                records, range.start(), range.end(), policy
        );

        List<String> columns = List.of(
                "Department", "Employees", "Total Records", "Present", "Absent",
                "Half-Day", "Leave", "WFH", "Late Check-ins", "Avg Hours", "Attendance %"
        );

        List<Map<String, Object>> rows = depts.stream().map(d -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("Department", d.department());
            row.put("Employees", d.totalEmployees());
            row.put("Total Records", d.totalRecords());
            row.put("Present", d.presentCount());
            row.put("Absent", d.absentCount());
            row.put("Half-Day", d.halfDayCount());
            row.put("Leave", d.leaveCount());
            row.put("WFH", d.wfhCount());
            row.put("Late Check-ins", d.lateCheckinCount());
            row.put("Avg Hours", d.averageWorkingHours());
            row.put("Attendance %", d.attendancePercentage() + "%");
            return row;
        }).toList();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("departmentsCount", rows.size());
        summary.put("totalRecords", records.size());

        return new ReportResponseDto(
                "department-wise",
                "Department-wise Attendance Report (" + range.start() + " to " + range.end() + ")",
                LocalDateTime.now(),
                range.start(),
                range.end(),
                policy,
                summary,
                columns,
                rows
        );
    }

    private ReportResponseDto buildEmployeeAggregatedReport(
            String reportType,
            String title,
            LocalDate start,
            LocalDate end,
            String employeeId,
            LeavePolicy policy) {
        List<EmployeeAttendance> records = filterEmployee(
                attendanceService.getAttendanceByDateRange(start, end), employeeId
        );
        Map<String, List<EmployeeAttendance>> byEmp = groupByEmployee(records);
        Set<LocalDate> holidays = calculationHelper.collectHolidayDates(records);
        long workingDays = calculationHelper.countWorkingDays(start, end, holidays);

        List<String> columns = List.of(
                "Employee ID", "Employee Name", "Department", "Working Days",
                "Present", "WFH", "Half-Day", "Absent", "Leave",
                "Total Hours", "Avg Hours", "Late Count", "Attendance %"
        );

        List<Map<String, Object>> rows = new ArrayList<>();
        double pctSum = 0.0;
        for (Map.Entry<String, List<EmployeeAttendance>> entry : byEmp.entrySet()) {
            List<EmployeeAttendance> empRecords = entry.getValue();
            EmployeeAttendance first = empRecords.get(0);
            AttendanceAnalyticsService.StatusCounts counts = analyticsService.countStatuses(empRecords);
            AttendanceAnalyticsService.WorkingHoursSummary hrs = analyticsService.summarizeWorkingHours(empRecords);

            double effectiveDays = calculationHelper.calculateEffectiveWorkingDays(workingDays, counts.leave, policy);
            double presentEq = calculationHelper.sumPresentEquivalentDays(empRecords);
            double pct = calculationHelper.calculateAttendancePercentage(presentEq, effectiveDays);
            pctSum += pct;

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("Employee ID", entry.getKey());
            row.put("Employee Name", first.getEmployeeName());
            row.put("Department", first.getDepartment());
            row.put("Working Days", effectiveDays);
            row.put("Present", counts.present);
            row.put("WFH", counts.wfh);
            row.put("Half-Day", counts.halfDay);
            row.put("Absent", counts.absent);
            row.put("Leave", counts.leave);
            row.put("Total Hours", hrs.totalHours());
            row.put("Avg Hours", hrs.averageHours());
            row.put("Late Count", counts.lateCheckin);
            row.put("Attendance %", pct + "%");
            rows.add(row);
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("employeesCount", rows.size());
        summary.put("workingDaysInRange", workingDays);
        summary.put("averageAttendancePercentage", rows.isEmpty() ? 0.0 : calculationHelper.roundTwoDecimals(pctSum / rows.size()));

        return new ReportResponseDto(
                reportType,
                title,
                LocalDateTime.now(),
                start,
                end,
                policy,
                summary,
                columns,
                rows
        );
    }

    private ReportResponseDto buildRecordListReport(
            String reportType,
            String title,
            LocalDate start,
            LocalDate end,
            LeavePolicy policy,
            List<EmployeeAttendance> records) {
        List<String> columns = List.of(
                "Attendance ID", "Employee ID", "Employee Name", "Department",
                "Date", "Day", "Check-in", "Check-out",
                "Working Hours", "Status", "Late Check-in", "Early Check-out", "Remarks"
        );

        List<Map<String, Object>> rows = records.stream().map(r -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("Attendance ID", r.getAttendanceId());
            row.put("Employee ID", r.getEmployeeId());
            row.put("Employee Name", r.getEmployeeName());
            row.put("Department", r.getDepartment());
            row.put("Date", r.getAttendanceDate() != null ? r.getAttendanceDate().toString() : "");
            row.put("Day", r.getDayOfWeek() != null ? r.getDayOfWeek() : "");
            row.put("Check-in", r.getCheckInTime() != null ? r.getCheckInTime().toString() : "—");
            row.put("Check-out", r.getCheckOutTime() != null ? r.getCheckOutTime().toString() : "—");
            row.put("Working Hours", r.getTotalWorkingHours() != null ? r.getTotalWorkingHours() : 0.0);
            row.put("Status", r.getAttendanceStatus() != null ? r.getAttendanceStatus().getLabel() : "");
            row.put("Late Check-in", r.isLateCheckin() ? "Yes (" + r.getLateMinutes() + "m)" : "No");
            row.put("Early Check-out", r.isEarlyCheckout() ? "Yes (" + r.getEarlyCheckoutMinutes() + "m)" : "No");
            row.put("Remarks", r.getRemarks() != null ? r.getRemarks() : "—");
            return row;
        }).toList();

        AttendanceAnalyticsService.StatusCounts counts = analyticsService.countStatuses(records);
        AttendanceAnalyticsService.WorkingHoursSummary hrs = analyticsService.summarizeWorkingHours(records);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalRecords", records.size());
        summary.put("presentCount", counts.present);
        summary.put("absentCount", counts.absent);
        summary.put("halfDayCount", counts.halfDay);
        summary.put("leaveCount", counts.leave);
        summary.put("wfhCount", counts.wfh);
        summary.put("lateCheckins", counts.lateCheckin);
        summary.put("earlyCheckouts", counts.earlyCheckout);
        summary.put("totalWorkingHours", hrs.totalHours());
        summary.put("averageWorkingHours", hrs.averageHours());

        return new ReportResponseDto(
                reportType,
                title,
                LocalDateTime.now(),
                start,
                end,
                policy,
                summary,
                columns,
                rows
        );
    }

    public byte[] exportReportAsCsv(ReportResponseDto report) {
        StringBuilder sb = new StringBuilder();
        sb.append(report.columns().stream().map(this::escapeCsv).collect(Collectors.joining(","))).append("\n");
        for (Map<String, Object> row : report.rows()) {
            String line = report.columns().stream()
                    .map(col -> escapeCsv(String.valueOf(row.getOrDefault(col, ""))))
                    .collect(Collectors.joining(","));
            sb.append(line).append("\n");
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    public byte[] exportReportAsPdf(ReportResponseDto report) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4.rotate(), 24, 24, 28, 24);
            PdfWriter.getInstance(document, out);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 15, new Color(30, 41, 59));
            Font metaFont = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(100, 116, 139));
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, Color.WHITE);
            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 8, new Color(15, 23, 42));

            Paragraph title = new Paragraph(report.title(), titleFont);
            title.setSpacingAfter(4);
            document.add(title);

            String meta = String.format(
                    "Generated: %s  |  Range: %s to %s  |  Leave Policy: %s  |  Rows: %d",
                    report.generatedAt().format(TS_FMT),
                    report.startDate(),
                    report.endDate(),
                    report.leavePolicy().name(),
                    report.rows().size()
            );
            Paragraph subtitle = new Paragraph(meta, metaFont);
            subtitle.setSpacingAfter(10);
            document.add(subtitle);

            if (report.columns().isEmpty()) {
                document.add(new Paragraph("No columns to display.", cellFont));
            } else {
                PdfPTable table = new PdfPTable(report.columns().size());
                table.setWidthPercentage(100);
                table.setHeaderRows(1);

                for (String col : report.columns()) {
                    PdfPCell cell = new PdfPCell(new Phrase(col, headerFont));
                    cell.setBackgroundColor(new Color(67, 56, 202));
                    cell.setPadding(5);
                    cell.setHorizontalAlignment(Element.ALIGN_LEFT);
                    table.addCell(cell);
                }

                boolean alt = false;
                for (Map<String, Object> row : report.rows()) {
                    Color rowColor = alt ? new Color(248, 250, 252) : Color.WHITE;
                    for (String col : report.columns()) {
                        PdfPCell cell = new PdfPCell(new Phrase(String.valueOf(row.getOrDefault(col, "")), cellFont));
                        cell.setBackgroundColor(rowColor);
                        cell.setPadding(4);
                        table.addCell(cell);
                    }
                    alt = !alt;
                }
                document.add(table);
            }

            document.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate PDF report: " + ex.getMessage(), ex);
        }
    }

    private String escapeCsv(String value) {
        if (value == null) {
            return "";
        }
        String sanitized = value.replace("\"", "\"\"");
        if (sanitized.contains(",") || sanitized.contains("\"") || sanitized.contains("\n")) {
            return "\"" + sanitized + "\"";
        }
        return sanitized;
    }

    private List<EmployeeAttendance> filterEmployee(List<EmployeeAttendance> records, String employeeId) {
        if (employeeId == null || employeeId.isBlank() || "ALL".equalsIgnoreCase(employeeId.trim())) {
            return records;
        }
        String target = employeeId.trim().toUpperCase();
        return records.stream()
                .filter(r -> target.equalsIgnoreCase(r.getEmployeeId()))
                .toList();
    }

    private Map<String, List<EmployeeAttendance>> groupByEmployee(List<EmployeeAttendance> records) {
        return records.stream()
                .collect(Collectors.groupingBy(
                        EmployeeAttendance::getEmployeeId,
                        LinkedHashMap::new,
                        Collectors.toList()
                ));
    }

    private DateRange resolveRange(LocalDate startDate, LocalDate endDate, Integer month, Integer year) {
        if (startDate != null && endDate != null) {
            attendanceService.validateDateRange(startDate, endDate);
            return new DateRange(startDate, endDate);
        }
        if (month != null && year != null) {
            attendanceService.validateMonthAndYear(month, year);
            YearMonth ym = YearMonth.of(year, month);
            return new DateRange(ym.atDay(1), ym.atEndOfMonth());
        }
        LocalDate now = LocalDate.now();
        return new DateRange(now.withDayOfMonth(1), now.withDayOfMonth(now.lengthOfMonth()));
    }

    private record DateRange(LocalDate start, LocalDate end) {
    }
}
