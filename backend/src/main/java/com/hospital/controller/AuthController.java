package com.hospital.controller;
import com.hospital.dto.LoginRequest;
import com.hospital.dto.RegisterRequest;
import com.hospital.model.LabReport;
import com.hospital.repository.LabReportRepository;
import com.hospital.security.JwtUtil;
import com.hospital.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Base64;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    @Autowired private AuthService authService;
    @Autowired private LabReportRepository labReportRepository;
    @Autowired private JwtUtil jwtUtil;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        try {
            return ResponseEntity.ok(authService.register(req));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        try {
            return ResponseEntity.ok(authService.login(req));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/lab-reports/download/{id}")
    public ResponseEntity<?> downloadLabReport(@PathVariable Long id, @RequestParam String token) {
        try {
            // Cryptographically validate the token passed via query parameter
            String email = jwtUtil.extractUsername(token);
            if (email == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid or expired download token.");
            }

            LabReport report = labReportRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Lab report not found."));

            String base64Data = report.getDocumentData();
            if (base64Data == null || base64Data.isEmpty()) {
                return ResponseEntity.badRequest().body("No file attachment is associated with this report.");
            }

            String base64Content = base64Data;
            if (base64Data.startsWith("data:")) {
                String[] parts = base64Data.split(";base64,");
                if (parts.length == 2) {
                    base64Content = parts[1];
                }
            }

            // Strip hidden formatting newlines or whitespaces
            base64Content = base64Content.replaceAll("\\s", "");

            byte[] fileBytes = Base64.getDecoder().decode(base64Content);
            String filename = report.getDocumentName() != null ? report.getDocumentName() : "report_" + id + ".bin";
            String contentType = report.getDocumentType() != null ? report.getDocumentType() : "application/octet-stream";

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .body(fileBytes);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Download failed: " + e.getMessage());
        }
    }
}