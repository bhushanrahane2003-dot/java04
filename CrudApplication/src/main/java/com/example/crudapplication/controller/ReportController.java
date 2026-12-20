package com.example.crudapplication.controller;

import com.example.crudapplication.dto.LeavePolicy;
import com.example.crudapplication.dto.ReportResponseDto;
import com.example.crudapplication.service.AttendanceReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * REST endpoints for generating all 9 attendance reports and exporting them as CSV or PDF.
 */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final AttendanceReportService reportService;

    public ReportController(AttendanceReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/daily")
    public ResponseEntity<ReportResponseDto> getDailyReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String employeeId,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        return ResponseEntity.ok(reportService.generateReport(
                "daily", date, null, null, null, null, employeeId, LeavePolicy.fromParam(leavePolicy)));
    }

    @GetMapping("/weekly")
    public ResponseEntity<ReportResponseDto> getWeeklyReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) String employeeId,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        return ResponseEntity.ok(reportService.generateReport(
                "weekly", null, startDate, null, null, null, employeeId, LeavePolicy.fromParam(leavePolicy)));
    }

    @GetMapping("/monthly")
    public ResponseEntity<ReportResponseDto> getMonthlyReport(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String employeeId,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        return ResponseEntity.ok(reportService.generateReport(
                "monthly", null, null, null, month, year, employeeId, LeavePolicy.fromParam(leavePolicy)));
    }

    @GetMapping("/employee-wise")
    public ResponseEntity<ReportResponseDto> getEmployeeWiseReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String employeeId,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        return ResponseEntity.ok(reportService.generateReport(
                "employee-wise", null, startDate, endDate, null, null, employeeId, LeavePolicy.fromParam(leavePolicy)));
    }

    @GetMapping("/department-wise")
    public ResponseEntity<ReportResponseDto> getDepartmentWiseReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        return ResponseEntity.ok(reportService.generateReport(
                "department-wise", null, startDate, endDate, null, null, null, LeavePolicy.fromParam(leavePolicy)));
    }

    @GetMapping("/late-checkins")
    public ResponseEntity<ReportResponseDto> getLateCheckinReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String employeeId) {
        return ResponseEntity.ok(reportService.generateReport(
                "late-checkins", null, startDate, endDate, null, null, employeeId, LeavePolicy.EXCLUDE));
    }

    @GetMapping("/early-checkouts")
    public ResponseEntity<ReportResponseDto> getEarlyCheckoutReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String employeeId) {
        return ResponseEntity.ok(reportService.generateReport(
                "early-checkouts", null, startDate, endDate, null, null, employeeId, LeavePolicy.EXCLUDE));
    }

    @GetMapping("/working-hours")
    public ResponseEntity<ReportResponseDto> getWorkingHoursReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String employeeId) {
        return ResponseEntity.ok(reportService.generateReport(
                "working-hours", null, startDate, endDate, month, year, employeeId, LeavePolicy.EXCLUDE));
    }

    @GetMapping("/attendance-percentage")
    public ResponseEntity<ReportResponseDto> getAttendancePercentageReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String employeeId,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        return ResponseEntity.ok(reportService.generateReport(
                "attendance-percentage", null, startDate, endDate, month, year, employeeId,
                LeavePolicy.fromParam(leavePolicy)));
    }

    @GetMapping("/export/csv")
    public ResponseEntity<byte[]> exportCsv(
            @RequestParam(defaultValue = "monthly") String type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String employeeId,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        ReportResponseDto report = reportService.generateReport(
                type, date, startDate, endDate, month, year, employeeId, LeavePolicy.fromParam(leavePolicy));
        byte[] csv = reportService.exportReportAsCsv(report);
        String filename = "attendance-report-" + report.reportType() + ".csv";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(new MediaType("text", "csv"))
                .body(csv);
    }

    @GetMapping("/export/pdf")
    public ResponseEntity<byte[]> exportPdf(
            @RequestParam(defaultValue = "monthly") String type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String employeeId,
            @RequestParam(required = false, defaultValue = "EXCLUDE") String leavePolicy) {
        ReportResponseDto report = reportService.generateReport(
                type, date, startDate, endDate, month, year, employeeId, LeavePolicy.fromParam(leavePolicy));
        byte[] pdf = reportService.exportReportAsPdf(report);
        String filename = "attendance-report-" + report.reportType() + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
