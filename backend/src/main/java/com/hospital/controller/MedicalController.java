package com.hospital.controller;

import com.hospital.model.MedicalRecord;
import com.hospital.model.Prescription;
import com.hospital.model.Appointment;
import com.hospital.model.Doctor;
import com.hospital.model.User;
import com.hospital.repository.*;
import com.hospital.model.LabReport;
import com.hospital.repository.LabReportRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/medical")
@CrossOrigin(origins = "*")
public class MedicalController {

    @Autowired private MedicalRecordRepository medicalRecordRepository;
    @Autowired private PrescriptionRepository prescriptionRepository;
    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private LabReportRepository labReportRepository;

    @PostMapping("/prescribe")
    public ResponseEntity<?> writePrescription(@RequestBody Map<String, Object> payload, jakarta.servlet.http.HttpServletRequest request) {
        try {
            Long doctorUserId = getUserId(request);
            if (doctorUserId == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

            Doctor doctor = doctorRepository.findAll().stream()
                .filter(d -> d.getUserId().equals(doctorUserId)).findFirst().orElse(null);
                
            if (doctor == null) return ResponseEntity.status(403).body(Map.of("error", "Not a doctor"));

            Long appointmentId = Long.parseLong(payload.get("appointmentId").toString());
            Appointment apt = appointmentRepository.findById(appointmentId).orElse(null);
            if (apt == null) return ResponseEntity.badRequest().body(Map.of("error", "Appointment not found"));

            MedicalRecord record = new MedicalRecord();
            record.setAppointmentId(appointmentId);
            record.setDoctorId(doctor.getId());
            record.setPatientId(apt.getPatientId());
            String diagnosis = (String) payload.get("diagnosis");
            if (diagnosis != null && diagnosis.length() > 250) diagnosis = diagnosis.substring(0, 250);
            record.setDiagnosis(diagnosis);
            
            String notes = (String) payload.get("notes");
            if (notes != null && notes.length() > 250) notes = notes.substring(0, 250);
            record.setNotes(notes);
            
            record.setVisitDate(LocalDate.now());
            
            MedicalRecord savedRecord = medicalRecordRepository.save(record);

            List<Map<String, String>> presPayload = (List<Map<String, String>>) payload.get("prescriptions");
            if (presPayload != null) {
                for (Map<String, String> pMap : presPayload) {
                    Prescription p = new Prescription();
                    p.setMedicalRecordId(savedRecord.getId());
                    p.setMedicineName(pMap.get("medicineName"));
                    p.setDosage(pMap.get("dosage"));
                    p.setDuration(pMap.get("duration"));
                    prescriptionRepository.save(p);
                }
            }
            
            apt.setStatus("COMPLETED");
            appointmentRepository.save(apt);

            return ResponseEntity.ok(Map.of("message", "Prescription saved successfully"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Internal Server Error: " + e.getMessage()));
        }
    }

    @GetMapping("/patient/records")
    public ResponseEntity<?> getPatientRecords(jakarta.servlet.http.HttpServletRequest request) {
        Long patientId = getUserId(request);
        if (patientId == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        List<MedicalRecord> records = medicalRecordRepository.findByPatientId(patientId);
        List<Map<String, Object>> response = new ArrayList<>();

        for (MedicalRecord record : records) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", record.getId());
            map.put("visitDate", record.getVisitDate());
            map.put("diagnosis", record.getDiagnosis());
            map.put("notes", record.getNotes());
            
            Doctor doc = doctorRepository.findById(record.getDoctorId()).orElse(null);
            if (doc != null) {
                userRepository.findById(doc.getUserId()).ifPresent(u -> map.put("doctorName", u.getName()));
                map.put("specialization", doc.getSpecialization());
            }

            List<Prescription> prescriptions = prescriptionRepository.findAll().stream()
                .filter(p -> p.getMedicalRecordId().equals(record.getId())).toList();
            map.put("prescriptions", prescriptions);

            response.add(map);
        }

        // Sort by date descending
        response.sort((m1, m2) -> {
            LocalDate d1 = (LocalDate) m1.get("visitDate");
            LocalDate d2 = (LocalDate) m2.get("visitDate");
            if (d1 == null) return 1;
            if (d2 == null) return -1;
            return d2.compareTo(d1);
        });

        return ResponseEntity.ok(response);
    }

    @GetMapping("/patient/lab-reports")
    public ResponseEntity<?> getPatientLabReports(jakarta.servlet.http.HttpServletRequest request) {
        Long patientId = getUserId(request);
        if (patientId == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        List<LabReport> reports = labReportRepository.findByPatientId(patientId);
        // Sort descending by date
        reports.sort((r1, r2) -> {
            if (r1.getTestDate() == null) return 1;
            if (r2.getTestDate() == null) return -1;
            return r2.getTestDate().compareTo(r1.getTestDate());
        });
        
        return ResponseEntity.ok(reports);
    }

    @GetMapping("/doctor/records")
    public ResponseEntity<?> getDoctorRecords(jakarta.servlet.http.HttpServletRequest request) {
        Long doctorUserId = getUserId(request);
        if (doctorUserId == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        Doctor doctor = doctorRepository.findAll().stream()
            .filter(d -> d.getUserId().equals(doctorUserId)).findFirst().orElse(null);
            
        if (doctor == null) return ResponseEntity.status(403).body(Map.of("error", "Not a doctor"));

        List<MedicalRecord> records = medicalRecordRepository.findAll().stream()
            .filter(r -> r.getDoctorId().equals(doctor.getId())).toList();
            
        List<Map<String, Object>> response = new ArrayList<>();

        for (MedicalRecord record : records) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", record.getId());
            map.put("visitDate", record.getVisitDate());
            map.put("diagnosis", record.getDiagnosis());
            map.put("notes", record.getNotes());
            
            userRepository.findById(record.getPatientId()).ifPresent(u -> {
                map.put("patientName", u.getName());
                if (u.getDateOfBirth() != null) {
                    map.put("patientAge", LocalDate.now().getYear() - u.getDateOfBirth().getYear());
                } else {
                    map.put("patientAge", "N/A");
                }
            });

            List<Prescription> prescriptions = prescriptionRepository.findAll().stream()
                .filter(p -> p.getMedicalRecordId().equals(record.getId())).toList();
            map.put("prescriptions", prescriptions);

            response.add(map);
        }

        response.sort((m1, m2) -> {
            LocalDate d1 = (LocalDate) m1.get("visitDate");
            LocalDate d2 = (LocalDate) m2.get("visitDate");
            if (d1 == null) return 1;
            if (d2 == null) return -1;
            return d2.compareTo(d1);
        });

        return ResponseEntity.ok(response);
    }

    @GetMapping("/doctor/profile")
    public ResponseEntity<?> getDoctorProfile(jakarta.servlet.http.HttpServletRequest request) {
        Long doctorUserId = getUserId(request);
        if (doctorUserId == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        User user = userRepository.findById(doctorUserId).orElse(null);
        Doctor doctor = doctorRepository.findAll().stream()
            .filter(d -> d.getUserId().equals(doctorUserId)).findFirst().orElse(null);
            
        if (doctor == null || user == null) return ResponseEntity.status(403).body(Map.of("error", "Not a doctor"));

        Map<String, Object> profile = new HashMap<>();
        profile.put("name", user.getName());
        profile.put("email", user.getEmail());
        profile.put("phone", user.getPhone());
        profile.put("specialization", doctor.getSpecialization());
        profile.put("experience", doctor.getExperienceYears());
        profile.put("fee", doctor.getConsultationFee());
        
        String availableDays = doctor.getAvailableDays();
        if (availableDays == null || availableDays.isEmpty()) {
            availableDays = "Mon-Sat";
        }
        profile.put("availableDays", availableDays);

        return ResponseEntity.ok(profile);
    }

    private Long getUserId(jakarta.servlet.http.HttpServletRequest request) {
        Object attr = request.getAttribute("userId");
        if (attr instanceof Long) return (Long) attr;
        if (attr instanceof Integer) return ((Integer) attr).longValue();
        if (attr instanceof String) return Long.parseLong((String) attr);
        return null;
    }
}
