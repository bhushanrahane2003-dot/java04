package com.example.crudapplication;

import com.example.crudapplication.controller.EmployeeAttendanceController;
import com.example.crudapplication.entity.AttendanceStatus;
import com.example.crudapplication.entity.EmployeeAttendance;
import com.example.crudapplication.exception.ResourceNotFoundException;
import com.example.crudapplication.service.EmployeeAttendanceService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(EmployeeAttendanceController.class)
class EmployeeAttendanceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private EmployeeAttendanceService attendanceService;

    private EmployeeAttendance sampleAttendance(Long id, AttendanceStatus statusValue) {
        EmployeeAttendance record = new EmployeeAttendance(
                "EMP001",
                "Aarav Sharma",
                "Engineering",
                LocalDate.of(2026, 12, 2),
                LocalTime.of(9, 15),
                LocalTime.of(18, 5),
                statusValue,
                "On time"
        );
        record.setAttendanceId(id);
        return record;
    }

    @Test
    void createAttendanceReturns201() throws Exception {
        EmployeeAttendance request = sampleAttendance(null, AttendanceStatus.PRESENT);
        EmployeeAttendance saved = sampleAttendance(1L, AttendanceStatus.PRESENT);
        when(attendanceService.createAttendance(any(EmployeeAttendance.class))).thenReturn(saved);

        mockMvc.perform(post("/api/attendance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.attendanceId").value(1))
                .andExpect(jsonPath("$.employeeId").value("EMP001"))
                .andExpect(jsonPath("$.attendanceStatus").value("Present"));
    }

    @Test
    void getAllAttendanceReturns200() throws Exception {
        when(attendanceService.getAllAttendance())
                .thenReturn(List.of(sampleAttendance(1L, AttendanceStatus.PRESENT)));

        mockMvc.perform(get("/api/attendance"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].attendanceId").value(1))
                .andExpect(jsonPath("$[0].employeeName").value("Aarav Sharma"));
    }

    @Test
    void getAttendanceByIdReturns200() throws Exception {
        when(attendanceService.getAttendanceById(1L))
                .thenReturn(sampleAttendance(1L, AttendanceStatus.HALF_DAY));

        mockMvc.perform(get("/api/attendance/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attendanceStatus").value("Half-Day"));
    }

    @Test
    void getMissingAttendanceReturns404() throws Exception {
        when(attendanceService.getAttendanceById(99L))
                .thenThrow(new ResourceNotFoundException("Attendance record not found with ID: 99"));

        mockMvc.perform(get("/api/attendance/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void updateAttendanceReturns200() throws Exception {
        EmployeeAttendance updated = sampleAttendance(1L, AttendanceStatus.HALF_DAY);
        updated.setRemarks("Left early for appointment");
        when(attendanceService.updateAttendance(eq(1L), any(EmployeeAttendance.class))).thenReturn(updated);

        mockMvc.perform(put("/api/attendance/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updated)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attendanceStatus").value("Half-Day"))
                .andExpect(jsonPath("$.remarks").value("Left early for appointment"));
    }

    @Test
    void deleteAttendanceReturns200() throws Exception {
        doNothing().when(attendanceService).deleteAttendance(1L);

        mockMvc.perform(delete("/api/attendance/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attendanceId").value(1));
    }

    @Test
    void corsPreflightAllowsFrontendOrigin() throws Exception {
        mockMvc.perform(options("/api/attendance")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }
}
