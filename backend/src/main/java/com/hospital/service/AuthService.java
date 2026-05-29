package com.hospital.service;
import com.hospital.dto.LoginRequest;
import com.hospital.dto.RegisterRequest;
import com.hospital.model.Doctor;
import com.hospital.model.User;
import com.hospital.repository.DoctorRepository;
import com.hospital.repository.UserRepository;
import com.hospital.security.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class AuthService {
    @Autowired private UserRepository userRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtUtil jwtUtil;

    @Value("${admin.secret.key}")
    private String adminSecretKey;

    public Map<String, Object> register(RegisterRequest req) {
        if ("ADMIN".equals(req.getRole()) && !adminSecretKey.equals(req.getAdminKey())) {
            throw new RuntimeException("Invalid admin key");
        }
        if (userRepository.existsByEmail(req.getEmail())) {
            throw new RuntimeException("Email already registered");
        }

        User user = new User();
        user.setName(req.getName());
        user.setEmail(req.getEmail());
        user.setPassword(passwordEncoder.encode(req.getPassword()));
        user.setRole(req.getRole());
        user.setPhone(req.getPhone());

        if ("PATIENT".equals(req.getRole())) {
            user.setDateOfBirth(req.getDateOfBirth());
            user.setBloodGroup(req.getBloodGroup());
        }

        user = userRepository.save(user);

        if ("DOCTOR".equals(req.getRole())) {
            Doctor doc = new Doctor();
            doc.setUserId(user.getId());
            doc.setSpecialization(req.getSpecialization());
            doc.setExperienceYears(req.getExperienceYears());
            doc.setConsultationFee(req.getConsultationFee());
            doctorRepository.save(doc);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Registered successfully as " + req.getRole());
        return response;
    }

    public Map<String, Object> login(LoginRequest req) {
        User user = userRepository.findByEmail(req.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(req.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid password");
        }

        if (!user.getRole().equals(req.getRole())) {
            throw new RuntimeException("You are not registered as " + req.getRole());
        }

        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getRole());
        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("role", user.getRole());
        response.put("name", user.getName());
        response.put("userId", user.getId());
        return response;
    }
}