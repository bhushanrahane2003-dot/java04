package com.example.crudapplication.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.TextStyle;
import java.util.Locale;

/**
 * JPA entity representing a single employee attendance record with derived working hours
 * and late check-in / early check-out indicators.
 */
@Entity
@Table(
        name = "employee_attendance",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_employee_attendance_date",
                columnNames = {"employee_id", "attendance_date"}
        )
)
public class EmployeeAttendance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "attendance_id")
    private Long attendanceId;

    @NotBlank(message = "Employee ID is required")
    @Size(max = 50, message = "Employee ID must not exceed 50 characters")
    @Column(name = "employee_id", nullable = false, length = 50)
    private String employeeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "employee_id",
            referencedColumnName = "employee_id",
            insertable = false,
            updatable = false,
            foreignKey = @ForeignKey(name = "fk_attendance_employee")
    )
    @JsonIgnore
    private Employee employee;

    @NotBlank(message = "Employee name is required")
    @Size(max = 100, message = "Employee name must not exceed 100 characters")
    @Column(name = "employee_name", nullable = false, length = 100)
    private String employeeName;

    @NotBlank(message = "Department is required")
    @Size(max = 100, message = "Department must not exceed 100 characters")
    @Column(name = "department", nullable = false, length = 100)
    private String department;

    @NotNull(message = "Attendance date is required")
    @Column(name = "attendance_date", nullable = false)
    private LocalDate attendanceDate;

    @Column(name = "check_in_time")
    private LocalTime checkInTime;

    @Column(name = "check_out_time")
    private LocalTime checkOutTime;

    @NotNull(message = "Attendance status is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "attendance_status", nullable = false, length = 25)
    private AttendanceStatus attendanceStatus;

    @Column(name = "total_working_hours")
    private Double totalWorkingHours;

    @Column(name = "is_late_checkin", nullable = false, columnDefinition = "boolean default false")
    private boolean lateCheckin;

    @Column(name = "is_early_checkout", nullable = false, columnDefinition = "boolean default false")
    private boolean earlyCheckout;

    @Size(max = 500, message = "Remarks must not exceed 500 characters")
    @Column(name = "remarks", length = 500)
    private String remarks;

    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = "timestamp default CURRENT_TIMESTAMP")
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false, columnDefinition = "timestamp default CURRENT_TIMESTAMP")
    private LocalDateTime updatedAt;

    @Transient
    private long lateMinutes;

    @Transient
    private long earlyCheckoutMinutes;

    @Transient
    private double expectedWorkingHours;

    @Transient
    private boolean underworked;

    public EmployeeAttendance() {
    }

    public EmployeeAttendance(
            String employeeId,
            String employeeName,
            String department,
            LocalDate attendanceDate,
            LocalTime checkInTime,
            LocalTime checkOutTime,
            AttendanceStatus attendanceStatus,
            String remarks) {
        this.employeeId = employeeId;
        this.employeeName = employeeName;
        this.department = department;
        this.attendanceDate = attendanceDate;
        this.checkInTime = checkInTime;
        this.checkOutTime = checkOutTime;
        this.attendanceStatus = attendanceStatus;
        this.remarks = remarks;
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    @Transient
    @JsonProperty("dayOfWeek")
    public String getDayOfWeek() {
        return attendanceDate != null
                ? attendanceDate.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH)
                : null;
    }

    public Long getAttendanceId() {
        return attendanceId;
    }

    public void setAttendanceId(Long attendanceId) {
        this.attendanceId = attendanceId;
    }

    public String getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(String employeeId) {
        this.employeeId = employeeId;
    }

    public Employee getEmployee() {
        return employee;
    }

    public void setEmployee(Employee employee) {
        this.employee = employee;
    }

    public String getEmployeeName() {
        return employeeName;
    }

    public void setEmployeeName(String employeeName) {
        this.employeeName = employeeName;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public LocalDate getAttendanceDate() {
        return attendanceDate;
    }

    public void setAttendanceDate(LocalDate attendanceDate) {
        this.attendanceDate = attendanceDate;
    }

    public LocalTime getCheckInTime() {
        return checkInTime;
    }

    public void setCheckInTime(LocalTime checkInTime) {
        this.checkInTime = checkInTime;
    }

    public LocalTime getCheckOutTime() {
        return checkOutTime;
    }

    public void setCheckOutTime(LocalTime checkOutTime) {
        this.checkOutTime = checkOutTime;
    }

    public AttendanceStatus getAttendanceStatus() {
        return attendanceStatus;
    }

    public void setAttendanceStatus(AttendanceStatus attendanceStatus) {
        this.attendanceStatus = attendanceStatus;
    }

    public Double getTotalWorkingHours() {
        return totalWorkingHours;
    }

    public void setTotalWorkingHours(Double totalWorkingHours) {
        this.totalWorkingHours = totalWorkingHours;
    }

    @JsonProperty("lateCheckin")
    public boolean isLateCheckin() {
        return lateCheckin;
    }

    public void setLateCheckin(boolean lateCheckin) {
        this.lateCheckin = lateCheckin;
    }

    @JsonProperty("earlyCheckout")
    public boolean isEarlyCheckout() {
        return earlyCheckout;
    }

    public void setEarlyCheckout(boolean earlyCheckout) {
        this.earlyCheckout = earlyCheckout;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public long getLateMinutes() {
        return lateMinutes;
    }

    public void setLateMinutes(long lateMinutes) {
        this.lateMinutes = lateMinutes;
    }

    public long getEarlyCheckoutMinutes() {
        return earlyCheckoutMinutes;
    }

    public void setEarlyCheckoutMinutes(long earlyCheckoutMinutes) {
        this.earlyCheckoutMinutes = earlyCheckoutMinutes;
    }

    public double getExpectedWorkingHours() {
        return expectedWorkingHours;
    }

    public void setExpectedWorkingHours(double expectedWorkingHours) {
        this.expectedWorkingHours = expectedWorkingHours;
    }

    public boolean isUnderworked() {
        return underworked;
    }

    public void setUnderworked(boolean underworked) {
        this.underworked = underworked;
    }
}
