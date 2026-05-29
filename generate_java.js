const fs = require('fs');
const path = require('path');

const BACKEND_DIR = "d:\\AI HospitalManagement\\backend\\src\\main\\java\\com\\hospital";

const models = {
    "User": `package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    @Column(unique = true, nullable = false)
    private String email;
    private String password;
    private String phone;
    private String role;
    private LocalDate dateOfBirth;
    private String bloodGroup;
    private LocalDateTime createdAt = LocalDateTime.now();
}`,

    "Appointment": `package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "appointments")
public class Appointment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long patientId;
    private Long doctorId;
    private Long slotId;
    private String status = "SCHEDULED";
    private String reason;
    private LocalDate appointmentDate;
    private LocalDateTime createdAt = LocalDateTime.now();
}`,
    "Doctor": `package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "doctors")
public class Doctor {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long userId;
    private Long departmentId;
    private String specialization;
    private Integer experienceYears;
    private Double consultationFee;
    private String availableDays;
}`,
    "MedicalRecord": `package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;

@Data
@Entity
@Table(name = "medical_records")
public class MedicalRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long patientId;
    private Long doctorId;
    private Long appointmentId;
    private String diagnosis;
    private String notes;
    private LocalDate visitDate;
}`,
    "Prescription": `package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "prescriptions")
public class Prescription {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long medicalRecordId;
    private String medicineName;
    private String dosage;
    private String duration;
}`,
    "ChatMessage": `package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "chat_messages")
public class ChatMessage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long userId;
    private String role;
    private String message;
    private String sessionId;
    private LocalDateTime createdAt = LocalDateTime.now();
}`
};

const repos = {
    "UserRepository": `package com.hospital.repository;
import com.hospital.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
}`,
    "DoctorRepository": `package com.hospital.repository;
import com.hospital.model.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Long> {
}`,
    "AppointmentRepository": `package com.hospital.repository;
import com.hospital.model.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByPatientId(Long patientId);
    List<Appointment> findByDoctorId(Long doctorId);
}`,
    "MedicalRecordRepository": `package com.hospital.repository;
import com.hospital.model.MedicalRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MedicalRecordRepository extends JpaRepository<MedicalRecord, Long> {
    List<MedicalRecord> findByPatientId(Long patientId);
}`,
    "PrescriptionRepository": `package com.hospital.repository;
import com.hospital.model.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
}`,
    "ChatMessageRepository": `package com.hospital.repository;
import com.hospital.model.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
}`
};

function writeFiles(dir, files) {
    fs.mkdirSync(dir, { recursive: true });
    for (const [name, content] of Object.entries(files)) {
        fs.writeFileSync(path.join(dir, name + ".java"), content);
    }
}

writeFiles(path.join(BACKEND_DIR, "model"), models);
writeFiles(path.join(BACKEND_DIR, "repository"), repos);
console.log("Java files generated.");
