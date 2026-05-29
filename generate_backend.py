import os

BASE_DIR = r"d:\AI HospitalManagement\backend\src\main\java\com\hospital"

models = {
    "User": """package com.hospital.model;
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
    private String role; // PATIENT, DOCTOR, ADMIN
    private LocalDate dateOfBirth;
    private String bloodGroup;
    private LocalDateTime createdAt = LocalDateTime.now();
}""",

    "Department": """package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "departments")
public class Department {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private String description;
}""",

    "Doctor": """package com.hospital.model;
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
}""",

    "TimeSlot": """package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalTime;

@Data
@Entity
@Table(name = "time_slots")
public class TimeSlot {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long doctorId;
    private LocalDate slotDate;
    private LocalTime slotTime;
    private Boolean isBooked = false;
}""",

    "Appointment": """package com.hospital.model;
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
    private String status = "SCHEDULED"; // SCHEDULED / COMPLETED / CANCELLED / NO_SHOW
    private String reason;
    private LocalDate appointmentDate;
    private LocalDateTime createdAt = LocalDateTime.now();
}""",

    "MedicalRecord": """package com.hospital.model;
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
}""",

    "Prescription": """package com.hospital.model;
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
}""",

    "LabReport": """package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;

@Data
@Entity
@Table(name = "lab_reports")
public class LabReport {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long patientId;
    private String testName;
    private String result;
    private String normalRange;
    private LocalDate reportDate;
    private Long uploadedBy;
}""",

    "Bed": """package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "beds")
public class Bed {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String wardType; // GENERAL / ICU / PRIVATE
    private String bedNumber;
    private Boolean isOccupied = false;
    private Long patientId;
}""",

    "Bill": """package com.hospital.model;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;

@Data
@Entity
@Table(name = "bills")
public class Bill {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long patientId;
    private Long appointmentId;
    private Double consultationFee;
    private Double medicineCost;
    private Double labCost;
    private Double totalAmount;
    private String paymentStatus = "PENDING"; // PENDING / PAID / WAIVED
    private LocalDate billDate;
}""",

    "ChatMessage": """package com.hospital.model;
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
    private String role; // 'user' or 'assistant'
    private String message;
    private String sessionId;
    private LocalDateTime createdAt = LocalDateTime.now();
}"""
}

repos = {
    name: f"""package com.hospital.repository;
import com.hospital.model.{name};
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface {name}Repository extends JpaRepository<{name}, Long> {{
    // You can add custom query methods here later
}}""" for name in models.keys()
}

# Add some custom repo methods
repos["UserRepository"] = """package com.hospital.repository;
import com.hospital.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
}"""

repos["AppointmentRepository"] = """package com.hospital.repository;
import com.hospital.model.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByPatientId(Long patientId);
    List<Appointment> findByDoctorId(Long doctorId);
}"""

def write_files(directory, file_dict):
    os.makedirs(directory, exist_ok=True)
    for name, content in file_dict.items():
        with open(os.path.join(directory, f"{name}.java"), "w") as f:
            f.write(content)

write_files(os.path.join(BASE_DIR, "model"), models)
write_files(os.path.join(BASE_DIR, "repository"), repos)

print("Models and Repositories generated successfully.")
