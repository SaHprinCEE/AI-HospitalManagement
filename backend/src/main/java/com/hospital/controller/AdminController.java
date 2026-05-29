package com.hospital.controller;

import com.hospital.model.Doctor;
import com.hospital.model.User;
import com.hospital.repository.DoctorRepository;
import com.hospital.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

import java.util.*;
import java.util.stream.Collectors;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.hospital.model.LabReport;
import com.hospital.repository.LabReportRepository;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired private UserRepository userRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private LabReportRepository labReportRepository;

    @GetMapping("/doctors")
    public List<Map<String, Object>> getDoctors() {
        return userRepository.findAll().stream()
            .filter(u -> "DOCTOR".equals(u.getRole()))
            .map(u -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", u.getId());
                map.put("name", u.getName());
                map.put("email", u.getEmail());
                map.put("phone", u.getPhone());
                
                doctorRepository.findAll().stream()
                    .filter(d -> d.getUserId().equals(u.getId()))
                    .findFirst()
                    .ifPresent(d -> {
                        map.put("specialization", d.getSpecialization());
                        map.put("experience", d.getExperienceYears());
                        map.put("fee", d.getConsultationFee());
                    });
                return map;
            })
            .collect(Collectors.toList());
    }

    @PostMapping("/doctors")
    public ResponseEntity<?> addDoctor(@RequestBody Map<String, Object> payload) {
        try {
            if (userRepository.findByEmail((String) payload.get("email")).isPresent()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Email already exists"));
            }

            User user = new User();
            user.setName((String) payload.get("name"));
            user.setEmail((String) payload.get("email"));
            user.setPassword(passwordEncoder.encode((String) payload.get("password")));
            user.setPhone((String) payload.get("phone"));
            user.setRole("DOCTOR");
            user = userRepository.save(user);

            Doctor doctor = new Doctor();
            doctor.setUserId(user.getId());
            doctor.setSpecialization((String) payload.get("specialization"));
            doctor.setExperienceYears(Integer.parseInt(payload.get("experience").toString()));
            doctor.setConsultationFee(Double.parseDouble(payload.get("fee").toString()));
            doctor.setAvailableDays("Mon-Sat");
            doctorRepository.save(doctor);

            return ResponseEntity.ok(Map.of("message", "Doctor added successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Failed to add doctor: " + e.getMessage()));
        }
    }

    @DeleteMapping("/doctors/{id}")
    public ResponseEntity<?> deleteDoctor(@PathVariable Long id) {
        doctorRepository.findAll().stream()
            .filter(d -> d.getUserId().equals(id))
            .findFirst()
            .ifPresent(d -> doctorRepository.delete(d));
            
        if(userRepository.existsById(id)){
            userRepository.deleteById(id);
        }
        return ResponseEntity.ok(Map.of("message", "Doctor deleted successfully"));
    }

    @GetMapping("/patients")
    public List<User> getPatients() {
        return userRepository.findAll().stream()
            .filter(u -> "PATIENT".equals(u.getRole()))
            .collect(Collectors.toList());
    }

    @GetMapping("/analytics")
    public Map<String, Object> getAnalytics() {
        Map<String, Object> map = new HashMap<>();
        long totalDoctors = userRepository.findAll().stream().filter(u -> "DOCTOR".equals(u.getRole())).count();
        long totalPatients = userRepository.findAll().stream().filter(u -> "PATIENT".equals(u.getRole())).count();
        
        map.put("totalDoctors", totalDoctors);
        map.put("totalPatients", totalPatients);
        map.put("activeAppointments", 0); // Placeholder
        map.put("systemStatus", "Healthy");
        return map;
    }

    @PostMapping("/lab-reports")
    public ResponseEntity<?> uploadLabReport(@RequestBody Map<String, Object> payload) {
        try {
            String email = (String) payload.get("email");
            String phone = (String) payload.get("phone");
            
            // Find a valid patient matching both email and phone
            Optional<User> patientOpt = userRepository.findAll().stream()
                .filter(u -> "PATIENT".equals(u.getRole()))
                .filter(u -> u.getEmail().equalsIgnoreCase(email) && u.getPhone().equals(phone))
                .findFirst();
                
            if (patientOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "No patient found matching the provided email and phone number"));
            }
            
            User patient = patientOpt.get();
            
            LabReport report = new LabReport();
            report.setPatientId(patient.getId());
            report.setTestName((String) payload.get("testName"));
            report.setTestDate(LocalDate.parse((String) payload.get("testDate")));
            report.setResult((String) payload.get("result"));
            report.setComments((String) payload.get("comments"));
            report.setUploadedBy("Admin");
            
            if (payload.containsKey("documentData")) {
                report.setDocumentData((String) payload.get("documentData"));
                report.setDocumentName((String) payload.get("documentName"));
                report.setDocumentType((String) payload.get("documentType"));
            }
            
            labReportRepository.save(report);
            
            return ResponseEntity.ok(Map.of("message", "Lab report uploaded successfully to " + patient.getName()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Failed to upload lab report: " + e.getMessage()));
        }
    }

    @GetMapping("/lab-reports")
    public List<Map<String, Object>> getAllLabReports() {
        return labReportRepository.findAll().stream()
            .map(report -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", report.getId());
                map.put("patientId", report.getPatientId());
                map.put("testName", report.getTestName());
                map.put("testDate", report.getTestDate());
                map.put("result", report.getResult());
                map.put("comments", report.getComments());
                map.put("uploadedBy", report.getUploadedBy());
                map.put("documentName", report.getDocumentName());
                map.put("documentData", report.getDocumentData());
                map.put("documentType", report.getDocumentType());
                
                userRepository.findById(report.getPatientId()).ifPresent(u -> {
                    map.put("patientName", u.getName());
                    map.put("patientEmail", u.getEmail());
                    map.put("patientPhone", u.getPhone());
                });
                return map;
            })
            .collect(Collectors.toList());
    }

    @DeleteMapping("/lab-reports/{id}")
    public ResponseEntity<?> deleteLabReport(@PathVariable Long id) {
        if (labReportRepository.existsById(id)) {
            labReportRepository.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "Lab report deleted successfully"));
        } else {
            return ResponseEntity.status(404).body(Map.of("error", "Lab report not found"));
        }
    }
}
