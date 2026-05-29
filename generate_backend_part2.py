import os

BASE_DIR = r"d:\AI HospitalManagement\backend\src\main\java\com\hospital"

dtos = {
    "RegisterRequest": """package com.hospital.dto;
import lombok.Data;
import java.time.LocalDate;

@Data
public class RegisterRequest {
    private String name;
    private String email;
    private String password;
    private String phone;
    private String role;
    private LocalDate dateOfBirth;
    private String bloodGroup;
    private String specialization;
    private Integer experienceYears;
    private Double consultationFee;
    private String adminKey;
}""",

    "LoginRequest": """package com.hospital.dto;
import lombok.Data;

@Data
public class LoginRequest {
    private String email;
    private String password;
    private String role;
}""",

    "ChatRequest": """package com.hospital.dto;
import lombok.Data;

@Data
public class ChatRequest {
    private String message;
    private String language;
}"""
}

security = {
    "JwtUtil": """package com.hospital.security;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.function.Function;

@Component
public class JwtUtil {
    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.expiration}")
    private long expiration;

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(secret.getBytes());
    }

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }
    
    public String extractRole(String token) {
        final Claims claims = extractAllClaims(token);
        return claims.get("role", String.class);
    }
    
    public Long extractUserId(String token) {
        final Claims claims = extractAllClaims(token);
        return claims.get("userId", Long.class);
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parserBuilder().setSigningKey(getSigningKey()).build().parseClaimsJws(token).getBody();
    }

    public String generateToken(Long userId, String email, String role) {
        return Jwts.builder()
                .setSubject(email)
                .claim("role", role)
                .claim("userId", userId)
                .setIssuedAt(new Date(System.currentTimeMillis()))
                .setExpiration(new Date(System.currentTimeMillis() + expiration))
                .signWith(getSigningKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    public boolean validateToken(String token, String username) {
        final String extractedUsername = extractUsername(token);
        return (extractedUsername.equals(username) && !isTokenExpired(token));
    }

    private boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
    }

    private Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }
}""",
    
    "JwtFilter": """package com.hospital.security;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.Collections;

@Component
public class JwtFilter extends OncePerRequestFilter {

    @Autowired
    private JwtUtil jwtUtil;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");
        String token = null;
        String email = null;

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            token = authHeader.substring(7);
            try {
                email = jwtUtil.extractUsername(token);
            } catch (Exception e) {
                // Invalid token
            }
        }

        if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            if (jwtUtil.validateToken(token, email)) {
                String role = jwtUtil.extractRole(token);
                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                        email, null, Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + role)));
                // We could set details but we keep it simple here
                SecurityContextHolder.getContext().setAuthentication(authToken);
                request.setAttribute("userId", jwtUtil.extractUserId(token));
                request.setAttribute("userRole", role);
            }
        }
        filterChain.doFilter(request, response);
    }
}""",
    "SecurityConfig": """package com.hospital.config;
import com.hospital.security.JwtFilter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.Arrays;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired
    private JwtFilter jwtFilter;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.cors().and().csrf().disable()
            .authorizeHttpRequests()
            .requestMatchers("/api/auth/**", "/api/departments/**").permitAll()
            .requestMatchers("/api/admin/**").hasRole("ADMIN")
            .requestMatchers("/api/doctor/**").hasRole("DOCTOR")
            .anyRequest().authenticated()
            .and()
            .sessionManagement().sessionCreationPolicy(SessionCreationPolicy.STATELESS);
            
        http.addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public CorsFilter corsFilter() {
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowCredentials(true);
        config.addAllowedOrigin("http://localhost:5173");
        config.addAllowedHeader("*");
        config.addAllowedMethod("*");
        source.registerCorsConfiguration("/**", config);
        return new CorsFilter(source);
    }
}"""
}

services = {
    "AuthService": """package com.hospital.service;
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
import java.util.Optional;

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
        return response;
    }
}""",
    
    "ChatService": """package com.hospital.service;
import com.hospital.dto.ChatRequest;
import com.hospital.model.*;
import com.hospital.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
public class ChatService {

    @Autowired private UserRepository userRepository;
    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private MedicalRecordRepository medicalRecordRepository;
    @Autowired private PrescriptionRepository prescriptionRepository;
    @Autowired private ChatMessageRepository chatMessageRepository;

    @Value("${claude.api.key}")
    private String claudeApiKey;

    public String processChat(Long userId, ChatRequest req) {
        User patient = userRepository.findById(userId).orElseThrow();
        
        // Fetch patient context
        List<Appointment> appointments = appointmentRepository.findByPatientId(userId);
        
        StringBuilder context = new StringBuilder();
        context.append("Appointments: ").append(appointments.size()).append("\\n");
        // Expand this with real queries in production

        String systemPrompt = buildHospitalSystemPrompt(patient, context.toString(), req.getLanguage());

        // Save User Message
        ChatMessage userMsg = new ChatMessage();
        userMsg.setUserId(userId);
        userMsg.setRole("user");
        userMsg.setMessage(req.getMessage());
        chatMessageRepository.save(userMsg);

        String botReply;
        if (claudeApiKey == null || claudeApiKey.equals("YOUR_CLAUDE_API_KEY")) {
            botReply = "I am a simulated AI. I see your blood group is " + patient.getBloodGroup() + 
                       ". Please add a valid Claude API key to backend properties to enable real AI.";
        } else {
            botReply = callClaudeApi(systemPrompt, req.getMessage());
        }

        // Save Bot Reply
        ChatMessage botMsg = new ChatMessage();
        botMsg.setUserId(userId);
        botMsg.setRole("assistant");
        botMsg.setMessage(botReply);
        chatMessageRepository.save(botMsg);

        return botReply;
    }

    private String buildHospitalSystemPrompt(User patient, String context, String language) {
        String langName = switch (language != null ? language : "en-IN") {
            case "hi-IN" -> "Hindi";
            case "bn-IN" -> "Bengali";
            case "ta-IN" -> "Tamil";
            case "te-IN" -> "Telugu";
            default -> "English";
        };

        return String.format(\"\"\"
            You are an AI assistant for CityHospital.
            PATIENT DETAILS:
            Name: %s | Blood Group: %s
            PATIENT DATA:
            %s
            YOUR RULES:
            1. Help with appointments, reports, billing, prescriptions only
            2. Suggest relevant department based on symptoms
            3. NEVER give a medical diagnosis
            4. For emergency symptoms always say: go to Emergency ward or call 112
            5. Reply ONLY in %s. Match the patient language exactly.
            6. Never make up any medical data not in the list above
            7. If data not available say: please check with the hospital desk
            \"\"\", patient.getName(), patient.getBloodGroup(), context, langName);
    }

    private String callClaudeApi(String system, String userMessage) {
        try {
            RestTemplate restTemplate = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.set("x-api-key", claudeApiKey);
            headers.set("anthropic-version", "2023-06-01");
            headers.set("content-type", "application/json");

            Map<String, Object> body = new HashMap<>();
            body.put("model", "claude-3-haiku-20240307");
            body.put("max_tokens", 1024);
            body.put("system", system);
            
            List<Map<String, String>> messages = new ArrayList<>();
            Map<String, String> msg = new HashMap<>();
            msg.put("role", "user");
            msg.put("content", userMessage);
            messages.add(msg);
            body.put("messages", messages);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            ResponseEntity<Map> response = restTemplate.exchange("https://api.anthropic.com/v1/messages", HttpMethod.POST, request, Map.class);
            
            Map<String, Object> respBody = response.getBody();
            List<Map<String, Object>> contentList = (List<Map<String, Object>>) respBody.get("content");
            return (String) contentList.get(0).get("text");
        } catch (Exception e) {
            e.printStackTrace();
            return "Error contacting AI service: " + e.getMessage();
        }
    }
}"""
}

controllers = {
    "AuthController": """package com.hospital.controller;
import com.hospital.dto.LoginRequest;
import com.hospital.dto.RegisterRequest;
import com.hospital.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    @Autowired private AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        try {
            return ResponseEntity.ok(authService.register(req));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        try {
            return ResponseEntity.ok(authService.login(req));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}""",

    "ChatController": """package com.hospital.controller;
import com.hospital.dto.ChatRequest;
import com.hospital.service.ChatService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    @Autowired private ChatService chatService;

    @PostMapping("/send")
    public ResponseEntity<?> sendMessage(@RequestBody ChatRequest req, HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) return ResponseEntity.status(401).body("Unauthorized");
        
        try {
            String reply = chatService.processChat(userId, req);
            return ResponseEntity.ok(Map.of("reply", reply));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}"""
}

def write_files(directory, file_dict):
    os.makedirs(directory, exist_ok=True)
    for name, content in file_dict.items():
        with open(os.path.join(directory, f"{name}.java"), "w") as f:
            f.write(content)

write_files(os.path.join(BASE_DIR, "dto"), dtos)
write_files(os.path.join(BASE_DIR, "security"), security)
write_files(os.path.join(BASE_DIR, "service"), services)
write_files(os.path.join(BASE_DIR, "controller"), controllers)
write_files(os.path.join(BASE_DIR, "config"), security) # Config is inside security dict

print("DTOs, Security, Services, Controllers generated.")
