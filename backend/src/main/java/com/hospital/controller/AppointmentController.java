package com.hospital.controller;

import com.hospital.model.Appointment;
import com.hospital.model.Bill;
import com.hospital.model.Doctor;
import com.hospital.model.User;
import com.hospital.repository.AppointmentRepository;
import com.hospital.repository.BillRepository;
import com.hospital.repository.DoctorRepository;
import com.hospital.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/appointments")
@CrossOrigin(origins = "*")
public class AppointmentController {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BillRepository billRepository;

    @GetMapping("/doctors")
    public ResponseEntity<?> getAllDoctors() {
        List<Doctor> doctors = doctorRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (Doctor doc : doctors) {
            User user = userRepository.findById(doc.getUserId()).orElse(null);
            if (user != null) {
                Map<String, Object> map = new HashMap<>();
                map.put("id", doc.getId());
                map.put("name", user.getName());
                map.put("specialization", doc.getSpecialization());
                map.put("experience", doc.getExperienceYears());
                map.put("fee", doc.getConsultationFee());
                map.put("rating", 4.5 + (Math.random() * 0.5)); // Fake rating between 4.5 - 5.0
                map.put("availableDays", "Mon-Sat");
                result.add(map);
            }
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/booked-slots")
    public ResponseEntity<?> getBookedSlots(@RequestParam Long doctorId, @RequestParam String date) {
        LocalDate localDate = LocalDate.parse(date);
        List<Appointment> apps = appointmentRepository.findAll().stream()
            .filter(a -> a.getDoctorId().equals(doctorId) && localDate.equals(a.getAppointmentDate()) && !"CANCELLED".equals(a.getStatus()))
            .collect(Collectors.toList());
            
        List<String> bookedSlots = apps.stream().map(Appointment::getTimeSlot).collect(Collectors.toList());
        return ResponseEntity.ok(bookedSlots);
    }

    @PostMapping("/book")
    public ResponseEntity<?> bookAppointment(@RequestBody Appointment appointment, jakarta.servlet.http.HttpServletRequest request) {
        Object attr = request.getAttribute("userId");
        if (attr instanceof Long) {
            appointment.setPatientId((Long) attr);
        } else if (attr instanceof Integer) {
            appointment.setPatientId(((Integer) attr).longValue());
        } else if (attr instanceof String) {
            appointment.setPatientId(Long.parseLong((String) attr));
        }

        // Double booking check
        boolean isBooked = appointmentRepository.findAll().stream()
            .anyMatch(a -> a.getDoctorId().equals(appointment.getDoctorId()) 
                        && a.getAppointmentDate().equals(appointment.getAppointmentDate())
                        && a.getTimeSlot().equals(appointment.getTimeSlot())
                        && !"CANCELLED".equals(a.getStatus()));
                        
        if (isBooked) {
            return ResponseEntity.badRequest().body(Map.of("error", "Slot already booked"));
        }
        
        Appointment saved = appointmentRepository.save(appointment);
        
        // Auto generate Bill
        Doctor doc = doctorRepository.findById(saved.getDoctorId()).orElse(null);
        if (doc != null) {
            Bill bill = new Bill();
            bill.setAppointmentId(saved.getId());
            bill.setPatientId(saved.getPatientId());
            bill.setAmount(doc.getConsultationFee());
            billRepository.save(bill);
        }
        
        return ResponseEntity.ok(Map.of("appointmentId", saved.getId(), "message", "Appointment confirmed"));
    }

    @GetMapping("/patient/my-records")
    public ResponseEntity<?> getPatientAppointments(jakarta.servlet.http.HttpServletRequest request) {
        Long patientId = null;
        Object attr = request.getAttribute("userId");
        if (attr instanceof Long) {
            patientId = (Long) attr;
        } else if (attr instanceof Integer) {
            patientId = ((Integer) attr).longValue();
        } else if (attr instanceof String) {
            patientId = Long.parseLong((String) attr);
        }
        
        if (patientId == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        
        List<Appointment> apps = appointmentRepository.findByPatientId(patientId);
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (Appointment a : apps) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", a.getId());
            map.put("appointmentDate", a.getAppointmentDate());
            map.put("timeSlot", a.getTimeSlot());
            map.put("status", a.getStatus());
            map.put("reason", a.getReason());
            map.put("allergies", a.getAllergies());
            
            Doctor doc = doctorRepository.findById(a.getDoctorId()).orElse(null);
            if (doc != null) {
                map.put("specialization", doc.getSpecialization());
                map.put("fee", doc.getConsultationFee());
                User user = userRepository.findById(doc.getUserId()).orElse(null);
                if (user != null) {
                    map.put("doctorName", user.getName());
                } else {
                    map.put("doctorName", "Unknown Doctor");
                }
            } else {
                map.put("doctorName", "Unknown Doctor");
                map.put("specialization", "General");
            }
            result.add(map);
        }
        
        // Sort by date descending
        result.sort((m1, m2) -> {
            LocalDate d1 = (LocalDate) m1.get("appointmentDate");
            LocalDate d2 = (LocalDate) m2.get("appointmentDate");
            if (d1 == null) return 1;
            if (d2 == null) return -1;
            return d2.compareTo(d1);
        });
        
        return ResponseEntity.ok(result);
    }

    @GetMapping("/doctor/my-appointments")
    public ResponseEntity<?> getDoctorAppointments(jakarta.servlet.http.HttpServletRequest request) {
        Long userId = null;
        Object attr = request.getAttribute("userId");
        if (attr instanceof Long) { userId = (Long) attr; } 
        else if (attr instanceof Integer) { userId = ((Integer) attr).longValue(); } 
        else if (attr instanceof String) { userId = Long.parseLong((String) attr); }
        
        if (userId == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        
        final Long finalUserId = userId;
        
        // Find doctor record for this user
        Optional<Doctor> docOpt = doctorRepository.findAll().stream()
            .filter(d -> d.getUserId().equals(finalUserId)).findFirst();
            
        if (docOpt.isEmpty()) return ResponseEntity.status(403).body(Map.of("error", "Not a doctor"));
        
        List<Appointment> apps = appointmentRepository.findAll().stream()
            .filter(a -> a.getDoctorId().equals(docOpt.get().getId()))
            .collect(Collectors.toList());
            
        List<Map<String, Object>> result = new ArrayList<>();
        for (Appointment a : apps) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", a.getId());
            map.put("appointmentDate", a.getAppointmentDate());
            map.put("timeSlot", a.getTimeSlot());
            map.put("status", a.getStatus());
            map.put("reason", a.getReason());
            map.put("allergies", a.getAllergies());
            
            userRepository.findById(a.getPatientId()).ifPresent(p -> {
                map.put("patientName", p.getName());
                map.put("patientPhone", p.getPhone());
                map.put("bloodGroup", p.getBloodGroup());
                if (p.getDateOfBirth() != null) {
                    map.put("patientAge", LocalDate.now().getYear() - p.getDateOfBirth().getYear());
                } else {
                    map.put("patientAge", "N/A");
                }
            });
            result.add(map);
        }
            
        return ResponseEntity.ok(result);
    }

    @GetMapping("/debug")
    public ResponseEntity<?> debugAppointments() {
        return ResponseEntity.ok(appointmentRepository.findAll());
    }
}
