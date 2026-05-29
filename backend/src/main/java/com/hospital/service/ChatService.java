package com.hospital.service;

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
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ChatService {

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private AppointmentRepository appointmentRepository;
    @Autowired
    private MedicalRecordRepository medicalRecordRepository;
    @Autowired
    private ChatMessageRepository chatMessageRepository;
    @Autowired
    private DoctorRepository doctorRepository;
    @Autowired
    private BillRepository billRepository;
    @Autowired
    private PrescriptionRepository prescriptionRepository;

    private final Map<Long, BookingSession> activeSessions = new java.util.concurrent.ConcurrentHashMap<>();
    private static final RestTemplate restTemplate = new RestTemplate();

    public static class BookingSession {
        public int step;
        public String department;
        public Long doctorId;
        public String doctorName;
        public String specialization;
        public double fee;
        public String date;
        public String timeSlot;

        public BookingSession(int step) {
            this.step = step;
        }
    }

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    public void resetSession(Long userId) {
        activeSessions.remove(userId);
    }

    public String processChat(Long userId, ChatRequest req) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID cannot be null");
        }

        User patient = userRepository.findById(userId).orElseThrow();
        String rawMsg = req.getMessage().trim();

        // 1. Save user chat message
        ChatMessage userMsg = new ChatMessage();
        userMsg.setUserId(userId);
        userMsg.setRole("user");
        userMsg.setMessage(rawMsg);
        chatMessageRepository.save(userMsg);

        String msgLower = rawMsg.toLowerCase().trim();

        // ── STEP-BY-STEP INTERACTIVE WIZARD FOR TYPING USERS ──
        try {
            // Check if user clicked YES or NO in the Confirm Booking widget
            if (activeSessions.containsKey(userId)) {
                BookingSession session = activeSessions.get(userId);
                
                // STEP 4 YES/NO CONFIRMATION
                if (session.step == 4) {
                    boolean isYes = msgLower.contains("yes") 
                        || msgLower.contains("confirm") 
                        || msgLower.contains("হ্যাঁ") 
                        || msgLower.contains("ஆம்") 
                        || msgLower.contains("हाँ") 
                        || msgLower.contains("हां") 
                        || msgLower.contains("అవును");
                        
                    boolean isNo = msgLower.contains("no") 
                        || msgLower.contains("cancel") 
                        || msgLower.contains("না") 
                        || msgLower.contains("இல்லை") 
                        || msgLower.contains("नहीं") 
                        || msgLower.contains("వద్దు") 
                        || msgLower.contains("కాదు");

                    if (isYes || isNo) {
                        activeSessions.remove(userId);
                        if (isYes) {
                            Appointment apt = new Appointment();
                            apt.setPatientId(userId);
                            apt.setDoctorId(session.doctorId);
                            apt.setAppointmentDate(LocalDate.parse(session.date));
                            apt.setTimeSlot(session.timeSlot);
                            apt.setReason("Booked via Interactive Chat Widget");
                            apt.setStatus("SCHEDULED");
                            apt.setPatientName(patient.getName());
                            apt.setPatientPhone(patient.getPhone());
                            apt.setBloodGroup(patient.getBloodGroup());
                            apt.setPatientAge("25");
                            appointmentRepository.save(apt);

                            String successTextEnglish = String.format("🎉 Appointment Booked Successfully! Your appointment with %s has been scheduled for %s at %s.", session.doctorName, session.date, session.timeSlot);
                            String successText = translateToLanguage(successTextEnglish, req.getLanguage());

                            ChatMessage botMsg = new ChatMessage();
                            botMsg.setUserId(userId);
                            botMsg.setRole("assistant");
                            botMsg.setMessage(successText);
                            chatMessageRepository.save(botMsg);

                            return successText;
                        } else {
                            String cancelTextEnglish = "Booking cancelled. How else can I help you today?";
                            String cancelText = translateToLanguage(cancelTextEnglish, req.getLanguage());
                            ChatMessage botMsg = new ChatMessage();
                            botMsg.setUserId(userId);
                            botMsg.setRole("assistant");
                            botMsg.setMessage(cancelText);
                            chatMessageRepository.save(botMsg);
                            return cancelText;
                        }
                    }
                }

                // STEP 1 or 2: DOCTOR NAME VOICE MATCHING
                if (session.step == 2 || session.step == 1) {
                    List<Doctor> allDocs = doctorRepository.findAll();
                    List<Long> allDocUserIds = allDocs.stream().filter(d -> d.getUserId() != null).map(Doctor::getUserId).collect(Collectors.toList());
                    List<User> allDocUsers = userRepository.findAllById(allDocUserIds);
                    Doctor matchedDoc = matchDoctorInMessage(msgLower, allDocs, allDocUsers);
                    if (matchedDoc != null) {
                        String docName = "";
                        User u = allDocUsers.stream().filter(usr -> usr.getId().equals(matchedDoc.getUserId())).findFirst().orElse(null);
                        if (u != null) docName = ensureSingleDrPrefix(u.getName());

                        session.step = 3;
                        session.doctorId = matchedDoc.getId();
                        session.doctorName = docName;
                        activeSessions.put(userId, session);

                        Map<String, Object> responseWidget = new HashMap<>();
                        responseWidget.put("type", "widget");
                        responseWidget.put("widgetType", "datetime_select");
                        Map<String, Object> docData = new HashMap<>();
                        docData.put("doctorId", matchedDoc.getId());
                        docData.put("name", docName);
                        responseWidget.put("data", docData);
                        responseWidget.put("text", translateToLanguage("Please choose a date and time slot for your appointment with " + docName + ":", req.getLanguage()));

                        String reply = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(responseWidget);
                        ChatMessage botMsg = new ChatMessage();
                        botMsg.setUserId(userId);
                        botMsg.setRole("assistant");
                        botMsg.setMessage(reply);
                        chatMessageRepository.save(botMsg);
                        return reply;
                    }
                }

                // STEP 3: DATE & TIME SLOT SPOKEN TRIGGERS
                if (session.step == 3 && !msgLower.startsWith("selected doctor id: ")) {
                    String date = null;
                    if (msgLower.contains("today") || msgLower.contains("आज") || msgLower.contains("আজ") || msgLower.contains("இன்று") || msgLower.contains("ఈరోజు")) {
                        date = LocalDate.now().toString();
                    } else if (msgLower.contains("tomorrow") || msgLower.contains("कल") || msgLower.contains("আগামীকাল") || msgLower.contains("நாளை") || msgLower.contains("రేపు")) {
                        date = LocalDate.now().plusDays(1).toString();
                    } else {
                        java.util.regex.Matcher m = java.util.regex.Pattern.compile("\\d{4}-\\d{2}-\\d{2}").matcher(rawMsg);
                        if (m.find()) {
                            date = m.group();
                        }
                    }

                    String timeSlot = null;
                    java.util.regex.Matcher tm = java.util.regex.Pattern.compile("\\d{1,2}:\\d{2}\\s*(AM|PM|am|pm)").matcher(rawMsg);
                    if (tm.find()) {
                        timeSlot = tm.group().toUpperCase();
                    } else {
                        if (msgLower.contains("10:30") || msgLower.contains("১০:৩০") || msgLower.contains("10.30") || msgLower.contains("10 30")) {
                            timeSlot = "10:30 AM";
                        } else if (msgLower.contains("9:00") || msgLower.contains("৯:০০") || msgLower.contains("9.00") || msgLower.contains("9 00")) {
                            timeSlot = "09:00 AM";
                        } else if (msgLower.contains("12:00") || msgLower.contains("১২:০০") || msgLower.contains("12.00") || msgLower.contains("12 00")) {
                            timeSlot = "12:00 PM";
                        } else if (msgLower.contains("2:00") || msgLower.contains("২:০০") || msgLower.contains("2.00") || msgLower.contains("2 00")) {
                            timeSlot = "02:00 PM";
                        } else if (msgLower.contains("3:30") || msgLower.contains("৩:৩০") || msgLower.contains("3.30") || msgLower.contains("3 30")) {
                            timeSlot = "03:30 PM";
                        } else if (msgLower.contains("5:00") || msgLower.contains("৫:০০") || msgLower.contains("5.00") || msgLower.contains("5 00")) {
                            timeSlot = "05:00 PM";
                        }
                    }

                    if (date != null || timeSlot != null) {
                        if (date == null) date = LocalDate.now().plusDays(1).toString();
                        if (timeSlot == null) timeSlot = "10:30 AM";

                        session.step = 4;
                        session.date = date;
                        session.timeSlot = timeSlot;
                        activeSessions.put(userId, session);

                        Doctor doc = doctorRepository.findById(session.doctorId).orElse(null);
                        double fee = doc != null ? doc.getConsultationFee() : 0.0;
                        String spec = doc != null ? doc.getSpecialization() : "";

                        Map<String, Object> responseWidget = new HashMap<>();
                        responseWidget.put("type", "widget");
                        responseWidget.put("widgetType", "confirm_booking");
                        Map<String, Object> confirmData = new HashMap<>();
                        confirmData.put("doctorName", session.doctorName);
                        confirmData.put("doctorId", session.doctorId);
                        confirmData.put("specialization", spec);
                        confirmData.put("fee", fee);
                        confirmData.put("date", date);
                        confirmData.put("timeSlot", timeSlot);
                        responseWidget.put("data", confirmData);
                        responseWidget.put("text", translateToLanguage("Please review the details below and confirm your appointment:", req.getLanguage()));

                        String reply = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(responseWidget);
                        ChatMessage botMsg = new ChatMessage();
                        botMsg.setUserId(userId);
                        botMsg.setRole("assistant");
                        botMsg.setMessage(reply);
                        chatMessageRepository.save(botMsg);
                        return reply;
                    }
                }
            }

            // Check if they selected date and time
            if (msgLower.startsWith("selected date: ")) {
                String temp = rawMsg.replace("Selected Date: ", "");
                String[] parts = temp.split(", Time: ");
                String dateStr = parts[0].trim();
                String timeStr = parts[1].trim();

                BookingSession session = activeSessions.getOrDefault(userId, new BookingSession(4));
                session.step = 4;
                session.date = dateStr;
                session.timeSlot = timeStr;
                activeSessions.put(userId, session);

                Doctor doc = doctorRepository.findById(session.doctorId).orElse(null);
                double fee = doc != null ? doc.getConsultationFee() : 0.0;
                String spec = doc != null ? doc.getSpecialization() : "";

                Map<String, Object> responseWidget = new HashMap<>();
                responseWidget.put("type", "widget");
                responseWidget.put("widgetType", "confirm_booking");
                Map<String, Object> confirmData = new HashMap<>();
                confirmData.put("doctorName", session.doctorName);
                confirmData.put("doctorId", session.doctorId);
                confirmData.put("specialization", spec);
                confirmData.put("fee", fee);
                confirmData.put("date", dateStr);
                confirmData.put("timeSlot", timeStr);
                responseWidget.put("data", confirmData);
                responseWidget.put("text", translateToLanguage("Please review the details below and confirm your appointment:", req.getLanguage()));

                String reply = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(responseWidget);
                ChatMessage botMsg = new ChatMessage();
                botMsg.setUserId(userId);
                botMsg.setRole("assistant");
                botMsg.setMessage(reply);
                chatMessageRepository.save(botMsg);
                return reply;
            }

            // Check if they selected a doctor
            if (msgLower.startsWith("selected doctor id: ")) {
                Long docId = Long.parseLong(rawMsg.replace("Selected Doctor ID: ", "").trim());
                Doctor doc = doctorRepository.findById(docId).orElse(null);
                String docName = "Unknown Doctor";
                if (doc != null && doc.getUserId() != null) {
                    User u = userRepository.findById(doc.getUserId()).orElse(null);
                    if (u != null) docName = ensureSingleDrPrefix(u.getName());
                }

                BookingSession session = activeSessions.getOrDefault(userId, new BookingSession(3));
                session.step = 3;
                session.doctorId = docId;
                session.doctorName = docName;
                activeSessions.put(userId, session);

                Map<String, Object> responseWidget = new HashMap<>();
                responseWidget.put("type", "widget");
                responseWidget.put("widgetType", "datetime_select");
                Map<String, Object> docData = new HashMap<>();
                docData.put("doctorId", docId);
                docData.put("name", docName);
                responseWidget.put("data", docData);
                responseWidget.put("text", translateToLanguage("Please choose a date and time slot for your appointment with " + docName + ":", req.getLanguage()));

                String reply = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(responseWidget);
                ChatMessage botMsg = new ChatMessage();
                botMsg.setUserId(userId);
                botMsg.setRole("assistant");
                botMsg.setMessage(reply);
                chatMessageRepository.save(botMsg);
                return reply;
            }

            // Check if they clicked a specialization from the Department Select widget or typed it
            String canonicalDept = getCanonicalDepartment(msgLower);
            if (canonicalDept != null) {
                String querySpec = canonicalDept.replace("medicine", "general").replace("general general", "general");
                List<Doctor> deptDocs = doctorRepository.findBySpecializationContainingIgnoreCase(querySpec);
                List<Long> deptDocUserIds = deptDocs.stream().filter(d -> d.getUserId() != null).map(Doctor::getUserId).collect(Collectors.toList());
                List<User> deptDocUsers = userRepository.findAllById(deptDocUserIds);

                List<Map<String, Object>> docWidgets = new ArrayList<>();
                for (Doctor doc : deptDocs) {
                    User u = deptDocUsers.stream().filter(usr -> usr.getId().equals(doc.getUserId())).findFirst().orElse(null);
                    if (u != null) {
                        Map<String, Object> w = new HashMap<>();
                        w.put("doctorId", doc.getId());
                        w.put("name", ensureSingleDrPrefix(u.getName()));
                        w.put("experience", doc.getExperienceYears());
                        w.put("fee", doc.getConsultationFee());
                        w.put("specialization", doc.getSpecialization());
                        docWidgets.add(w);
                    }
                }

                // Format the canonical department for display
                String displayDept = "Cardiology";
                if (canonicalDept.equals("orthopedics")) displayDept = "Orthopedics";
                else if (canonicalDept.equals("neurology")) displayDept = "Neurology";
                else if (canonicalDept.equals("dermatology")) displayDept = "Dermatology";
                else if (canonicalDept.equals("pediatrics")) displayDept = "Pediatrics";
                else if (canonicalDept.equals("general medicine")) displayDept = "General Medicine";

                BookingSession session = activeSessions.getOrDefault(userId, new BookingSession(2));
                session.step = 2;
                session.specialization = displayDept;
                activeSessions.put(userId, session);

                Map<String, Object> responseWidget = new HashMap<>();
                responseWidget.put("type", "widget");
                responseWidget.put("widgetType", "doctor_select");
                responseWidget.put("data", docWidgets);
                responseWidget.put("text", translateToLanguage("Great! Here are the available doctors in " + displayDept + ". Please select a doctor:", req.getLanguage()));

                String reply = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(responseWidget);
                ChatMessage botMsg = new ChatMessage();
                botMsg.setUserId(userId);
                botMsg.setRole("assistant");
                botMsg.setMessage(reply);
                chatMessageRepository.save(botMsg);
                return reply;
            }

            // If they ask to book an appointment globally (typing flow start)
            if (msgLower.contains("book") || msgLower.contains("appointment") || msgLower.contains("schedule")
                    || msgLower.contains("बुक") || msgLower.contains("अपॉइंटमेंट") || msgLower.contains("नियुक्ति")
                    || msgLower.contains("অ্যাপয়েন্টমেন্ট") || msgLower.contains("বুক করতে") || msgLower.contains("বুক করুন") || msgLower.contains("বুক")
                    || msgLower.contains("பதிவு") || msgLower.contains("சந்திப்பு") || msgLower.contains("புக்") || msgLower.contains("முன்பதிவு")
                    || msgLower.contains("అపాయింట్‌మెంట్") || msgLower.contains("బుక్") || msgLower.contains("బుకింగ్")) {
                // Check if they mentioned any doctor name or symptom keywords (if so, bypass and do voice/direct flow!)
                List<Doctor> allDocs = doctorRepository.findAll();
                List<Long> allDocUserIds = allDocs.stream().filter(d -> d.getUserId() != null).map(Doctor::getUserId).collect(Collectors.toList());
                List<User> allDocUsers = userRepository.findAllById(allDocUserIds);
                boolean mentionsDoctor = matchDoctorInMessage(msgLower, allDocs, allDocUsers) != null;

                boolean mentionsSymptom = msgLower.contains("cardio") || msgLower.contains("heart") || msgLower.contains("chest pain") || msgLower.contains("breathless") || msgLower.contains("cardiology")
                    || msgLower.contains("ortho") || msgLower.contains("bone") || msgLower.contains("joint") || msgLower.contains("fracture") || msgLower.contains("knee") || msgLower.contains("orthopedics")
                    || msgLower.contains("neuro") || msgLower.contains("brain") || msgLower.contains("headache") || msgLower.contains("migraine") || msgLower.contains("dizzy") || msgLower.contains("neurology")
                    || msgLower.contains("skin") || msgLower.contains("derma") || msgLower.contains("rash") || msgLower.contains("acne") || msgLower.contains("itch") || msgLower.contains("dermatology")
                    || msgLower.contains("child") || msgLower.contains("pediat") || msgLower.contains("baby") || msgLower.contains("kid") || msgLower.contains("infant") || msgLower.contains("pediatrics")
                    || msgLower.contains("हार्ट") || msgLower.contains("दिल") || msgLower.contains("छाती में दर्द") || msgLower.contains("छाती का दर्द")
                    || msgLower.contains("हड्डी") || msgLower.contains("जोड़") || msgLower.contains("टूटना") || msgLower.contains("घुटने")
                    || msgLower.contains("दिमाग") || msgLower.contains("सिरदर्द") || msgLower.contains("चक्कर")
                    || msgLower.contains("त्वचा") || msgLower.contains("चर्म") || msgLower.contains("खुजली") || msgLower.contains("दाने")
                    || msgLower.contains("बच्चा") || msgLower.contains("शिशु")
                    || msgLower.contains("হার্ট") || msgLower.contains("বুকের ব্যথা") || msgLower.contains("বুকে ব্যথা") || msgLower.contains("হার্টের সমস্যা")
                    || msgLower.contains("হাড়") || msgLower.contains("জয়েন্ট") || msgLower.contains("হাঁটু")
                    || msgLower.contains("মাথা") || msgLower.contains("মাথাব্যথা")
                    || msgLower.contains("ত্বক") || msgLower.contains("চুলকানি")
                    || msgLower.contains("বাচ্চা") || msgLower.contains("শিশু")
                    || msgLower.contains("இதயம்") || msgLower.contains("நெஞ்சு வலி") || msgLower.contains("நெஞ்சில் வலி")
                    || msgLower.contains("எலும்பு") || msgLower.contains("மூட்டு")
                    || msgLower.contains("மூளை") || msgLower.contains("தலைவலி")
                    || msgLower.contains("தோல்") || msgLower.contains("அரிப்பு")
                    || msgLower.contains("குழந்தை")
                    || msgLower.contains("గుండె") || msgLower.contains("ఛాతి నొప్పి") || msgLower.contains("గుండె నొప్పి")
                    || msgLower.contains("ఎముక") || msgLower.contains("కీళ్ల")
                    || msgLower.contains("మెదడు") || msgLower.contains("తలనొప్పి")
                    || msgLower.contains("చర్మం") || msgLower.contains("దురద")
                    || msgLower.contains("పిల్లల") || msgLower.contains("శిశువు");

                if (!mentionsDoctor && !mentionsSymptom) {
                    // Start the step-by-step interactive typing wizard!
                    BookingSession session = new BookingSession(1);
                    activeSessions.put(userId, session);

                    List<String> depts = Arrays.asList("General Medicine", "Cardiology", "Pediatrics", "Dermatology", "Neurology", "Orthopedics");
                    Map<String, Object> responseWidget = new HashMap<>();
                    responseWidget.put("type", "widget");
                    responseWidget.put("widgetType", "department_select");
                    responseWidget.put("data", depts);
                    responseWidget.put("text", translateToLanguage("Please select a medical department specialization:", req.getLanguage()));

                    String reply = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(responseWidget);
                    ChatMessage botMsg = new ChatMessage();
                    botMsg.setUserId(userId);
                    botMsg.setRole("assistant");
                    botMsg.setMessage(reply);
                    chatMessageRepository.save(botMsg);
                    return reply;
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        String botReply = "";

        // 2. Load context: appointments, medical records, bills
        List<Appointment> appointments = appointmentRepository.findByPatientId(userId);
        List<MedicalRecord> records = medicalRecordRepository.findByPatientId(userId);
        List<Bill> bills = billRepository.findByPatientId(userId);

        StringBuilder context = new StringBuilder();

        // ── FIX 1: Appointments — pre-fetch all doctors and users in 2 queries ──
        List<Long> apptDoctorIds = appointments.stream()
                .filter(a -> a.getDoctorId() != null)
                .map(Appointment::getDoctorId)
                .distinct()
                .collect(Collectors.toList());

        List<Doctor> apptDoctors = doctorRepository.findAllById(apptDoctorIds);

        List<Long> apptDocUserIds = apptDoctors.stream()
                .filter(d -> d.getUserId() != null)
                .map(Doctor::getUserId)
                .collect(Collectors.toList());

        List<User> apptDocUsers = userRepository.findAllById(apptDocUserIds);

        // Build lookup maps — no DB calls inside loop
        Map<Long, Doctor> doctorMap = new HashMap<>();
        for (Doctor d : apptDoctors) doctorMap.put(d.getId(), d);

        Map<Long, String> apptUserNames = new HashMap<>();
        for (User u : apptDocUsers) apptUserNames.put(u.getId(), u.getName());

        context.append("APPOINTMENTS:\n");
        if (appointments.isEmpty()) {
            context.append("• No appointments found.\n");
        } else {
            for (Appointment app : appointments) {
                String docName = "Unknown Doctor";
                String specialization = "";
                if (app.getDoctorId() != null) {
                    Doctor d = doctorMap.get(app.getDoctorId());
                    if (d != null) {
                        specialization = d.getSpecialization();
                        docName = apptUserNames.getOrDefault(d.getUserId(), "Unknown");
                    }
                }
                context.append(String.format(
                        "• Appointment with %s (%s) on %s at %s. Status: %s. Reason: %s.\n",
                        ensureSingleDrPrefix(docName), specialization, app.getAppointmentDate(),
                        app.getTimeSlot(), app.getStatus(), app.getReason()));
            }
        }

        // ── FIX 2: Medical Records — pre-fetch all doctors and users in 2 queries ──
        List<Long> recDoctorIds = records.stream()
                .filter(r -> r.getDoctorId() != null)
                .map(MedicalRecord::getDoctorId)
                .distinct()
                .collect(Collectors.toList());

        List<Doctor> recDoctors = doctorRepository.findAllById(recDoctorIds);

        List<Long> recDocUserIds = recDoctors.stream()
                .filter(d -> d.getUserId() != null)
                .map(Doctor::getUserId)
                .collect(Collectors.toList());

        List<User> recDocUsers = userRepository.findAllById(recDocUserIds);

        Map<Long, String> recDoctorNames = new HashMap<>();
        for (int i = 0; i < recDoctors.size(); i++) {
            Doctor d = recDoctors.get(i);
            String name = recDocUsers.stream()
                    .filter(u -> u.getId().equals(d.getUserId()))
                    .map(User::getName)
                    .findFirst()
                    .orElse("Unknown");
            recDoctorNames.put(d.getId(), name);
        }

        context.append("\nMEDICAL RECORDS & PRESCRIPTIONS:\n");
        if (records.isEmpty()) {
            context.append("• No medical records found.\n");
        } else {
            for (MedicalRecord rec : records) {
                String docName = recDoctorNames.getOrDefault(rec.getDoctorId(), "Unknown Doctor");
                context.append(String.format(
                        "• Record on %s by %s: Diagnosis: %s. Notes: %s.\n",
                        rec.getVisitDate(), ensureSingleDrPrefix(docName), rec.getDiagnosis(), rec.getNotes()));

                List<Prescription> prescriptions =
                        prescriptionRepository.findByMedicalRecordId(rec.getId());
                if (!prescriptions.isEmpty()) {
                    context.append("  Prescriptions:\n");
                    for (Prescription pr : prescriptions) {
                        context.append(String.format(
                                "  • Medicine: %s, Dosage: %s, Duration: %s\n",
                                pr.getMedicineName(), pr.getDosage(), pr.getDuration()));
                    }
                }
            }
        }

        // Bills — no loop DB issue here, just append directly
        context.append("\nBILLS:\n");
        if (bills.isEmpty()) {
            context.append("• No bills found.\n");
        } else {
            for (Bill b : bills) {
                context.append(String.format(
                        "• Bill ID: %s, Amount: ₹%s, Status: %s, Issued At: %s\n",
                        b.getId(), b.getAmount(), b.getStatus(), b.getIssuedAt()));
            }
        }

        // Detect keyword from patient message
        msgLower = rawMsg.toLowerCase();

        // ALWAYS fetch all doctors to ensure complete hospital knowledge is passed to the AI and simulator
        List<Doctor> allDocs = doctorRepository.findAll();

        List<Long> allDocUserIds = allDocs.stream()
                .filter(d -> d.getUserId() != null)
                .map(Doctor::getUserId)
                .collect(Collectors.toList());

        // ONE single query — fetches all doctor user names at once
        List<User> allDocUsers = userRepository.findAllById(allDocUserIds);

        // Put in map for fast lookup — zero DB calls in loop below
        Map<Long, String> userIdToName = new HashMap<>();
        for (User u : allDocUsers) {
            userIdToName.put(u.getId(), u.getName());
        }

        StringBuilder docsContext = new StringBuilder("\nAVAILABLE DOCTORS AT CITYHOSPITAL:\n");
        for (Doctor doc : allDocs) {
            if (doc.getUserId() != null) {
                String docName = userIdToName.getOrDefault(doc.getUserId(), "Unknown");
                docsContext.append(String.format(
                        "- %s (Specialty: %s, ID: %s, Consultation Fee: ₹%s)\n",
                        ensureSingleDrPrefix(docName),
                        doc.getSpecialization(),
                        doc.getId(),
                        doc.getConsultationFee()));
            }
        }
        context.append(docsContext.toString());

        // Build system prompt
        String systemPrompt = buildHospitalSystemPrompt(patient, context.toString(), req.getLanguage());

        // Call Gemini or simulated reply
        if (geminiApiKey == null || geminiApiKey.trim().isEmpty() || geminiApiKey.equals("YOUR_GEMINI_API_KEY")) {
            botReply = getSmartSimulatedReply(patient, context.toString(), rawMsg, req.getLanguage());
        } else {
            botReply = callGeminiApi(systemPrompt, rawMsg);
            if (botReply.startsWith("⏳ Our AI assistant is temporarily resting!") || botReply.contains("resting") || botReply.contains("quota") || botReply.contains("Error contacting") || botReply.contains("could not get a response")) {
                String switchMsg = "\n\n(Note: Google Gemini API is temporarily offline, so the system has seamlessly switched to the local AI Simulator to keep all features working!)";
                if ("hi".equals(req.getLanguage())) {
                    switchMsg = "\n\n(नोट: गूगल जेमिनी एपीआई अस्थायी रूप से ऑफ़लाइन है, इसलिए सिस्टम सुचारू रूप से लोकल एआई सिम्युलेटर पर स्विच हो गया है ताकि सभी सुविधाएं चालू रहें!)";
                } else if ("bn".equals(req.getLanguage())) {
                    switchMsg = "\n\n(দ্রষ্টব্য: গুগল জেমিনি এপিআই সাময়িকভাবে অফলাইন, তাই সমস্ত বৈশিষ্ট্য চালু রাখতে সিস্টেমটি নির্বিঘ্নে লোকাল এআই সিমুলেটরে স্থানান্তরিত হয়েছে!)";
                } else if ("ta".equals(req.getLanguage())) {
                    switchMsg = "\n\n(குறிப்பு: கூகிள் ஜெமினி ஏபிஐ தற்காலிகமாக ஆஃப்லைனில் உள்ளது, எனவே அனைத்து அம்சங்களும் தொடர்ந்து செயல்பட கணினி தடையின்றி உள்ளூர் ஏஐ சிமுலேட்டருக்கு மாறியுள்ளது!)";
                } else if ("te".equals(req.getLanguage())) {
                    switchMsg = "\n\n(గమనిక: గూగుల్ జెమిని API తాత్కాలికంగా ఆఫ్‌లైన్‌లో ఉంది, కాబించి అన్ని ఫీచర్లు పని చేయడానికి సిస్టమ్ సజావుగా స్థానిక AI సిమ్యులేటర్‌కు మారింది!)";
                }
                botReply = getSmartSimulatedReply(patient, context.toString(), rawMsg, req.getLanguage()) + switchMsg;
            }
        }

        // 3. Process auto-book from Gemini JSON if matched
        if (botReply.trim().startsWith("{") && botReply.contains("auto_book")) {
            try {
                com.fasterxml.jackson.databind.ObjectMapper mapper =
                        new com.fasterxml.jackson.databind.ObjectMapper();
                Map<String, Object> map = mapper.readValue(botReply.trim(),
                        new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {});

                Number docIdNum = (Number) map.get("doctorId");
                String dateStr = (String) map.get("date");
                String timeSlot = (String) map.get("timeSlot");
                String successText = (String) map.get("text");

                if (docIdNum != null && dateStr != null && timeSlot != null) {
                    Appointment apt = new Appointment();
                    apt.setPatientId(userId);
                    apt.setDoctorId(docIdNum.longValue());
                    apt.setAppointmentDate(LocalDate.parse(dateStr));
                    apt.setTimeSlot(timeSlot);
                    apt.setReason("Booked automatically via Voice/Chat AI");
                    apt.setStatus("SCHEDULED");
                    apt.setPatientName(patient.getName());
                    apt.setPatientPhone(patient.getPhone());
                    apt.setBloodGroup(patient.getBloodGroup());
                    apt.setPatientAge("25");
                    appointmentRepository.save(apt);

                    botReply = successText;
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
        }

        // 4. Save assistant chat message
        ChatMessage botMsg = new ChatMessage();
        botMsg.setUserId(userId);
        botMsg.setRole("assistant");
        botMsg.setMessage(botReply);
        chatMessageRepository.save(botMsg);

        return botReply;
    }

    private String buildHospitalSystemPrompt(User patient, String context, String language) {
        String langName = "English";
        String langScript = "Latin";
        if ("hi-IN".equals(language)) {
            langName = "Hindi";
            langScript = "Devanagari";
        } else if ("bn-IN".equals(language)) {
            langName = "Bengali";
            langScript = "Bengali";
        } else if ("ta-IN".equals(language)) {
            langName = "Tamil";
            langScript = "Tamil";
        } else if ("te-IN".equals(language)) {
            langName = "Telugu";
            langScript = "Telugu";
        }

        return String.format(
                "You are an AI assistant for CityHospital.\n" +
                        "PATIENT DETAILS:\nName: %s | Blood Group: %s\n" +
                        "PATIENT DATA:\n%s\n" +
                        "YOUR RULES:\n" +
                        "1. Help with appointments, reports, billing, prescriptions only\n" +
                        "2. Suggest relevant department based on symptoms\n" +
                        "3. NEVER give a medical diagnosis\n" +
                        "4. CRITICAL LANGUAGE CONSTRAINT: The patient has selected %s language. You MUST reply ONLY in %s language using the %s script. Never respond in English or any other language. If the user messages you, respond in %s natively, naturally, and beautifully.\n" +
                        "5. If the patient asks for their appointments, records, prescriptions, or bills, ALWAYS look at the PATIENT DATA section and directly list their active records, bills, prescriptions, or appointments with specific dates, times, and doctor names. NEVER say you cannot show it due to privacy because this is a highly secure patient-specific portal.\n" +
                        "6. When presenting lists of appointments, records, prescriptions, or bills, ALWAYS use the bullet point symbol '•' (unicode character U+2022) to start each list item instead of an asterisk '*'. NEVER use a raw asterisk '*' as a bullet point indicator, so there is only 1 clean bullet point per item.\n" +
                        "7. Keep your responses concise, clear, and direct. Keep explanations brief to ensure high speed. Answer in maximum 2-3 sentences unless listing patient records.\n" +
                        "8. If the patient wants to book an appointment:\n" +
                        "   - If they ask to book an appointment with a doctor who is NOT listed in the AVAILABLE DOCTORS AT CITYHOSPITAL list, you MUST tell them clearly that the doctor is not registered at CityHospital, and politely ask them to choose from the available doctor list.\n" +
                        "   - If they have not specified the doctor's name, date, or time slot, ask them politely for the missing details.\n" +
                        "   - Once they have provided a doctor's name (matching one of the available doctors in the AVAILABLE DOCTORS AT CITYHOSPITAL list), a date (e.g., today, tomorrow, or a specific date in 2026), and a time slot (e.g., 10:30 AM), you MUST respond with a structured JSON string in this exact format: {\"type\":\"widget\",\"widgetType\":\"auto_book\",\"doctorName\":\"Dr. <Doctor Name>\",\"doctorId\":<Doctor ID>,\"date\":\"YYYY-MM-DD\",\"timeSlot\":\"<Time Slot, e.g. 10:30 AM>\",\"text\":\"🎉 Appointment Booked Successfully! Your appointment with Dr. <Doctor Name> has been scheduled for <Date> at <Time Slot>.\"}\n" +
                        "   - You MUST output this JSON response directly as soon as those three pieces of information are gathered. Do NOT ask for any final confirmation or display any booking options.\n" +
                        "9. CRITICAL FORMATTING CONSTRAINT: NEVER use any asterisks ('*') or double asterisks ('**') for bolding or italics in your responses. You MUST write only in plain, natural text without any markdown formatting characters.",
                patient.getName(), patient.getBloodGroup(), context, langName, langName, langScript, langName);
    }

    private String translateDept(String dept, String lang) {
        if (dept == null) return "";
        if ("Cardiology".equalsIgnoreCase(dept)) {
            if ("hi".equals(lang)) return "हृदय रोग (Cardiology)";
            if ("bn".equals(lang)) return "হৃদরোগ (Cardiology)";
            if ("ta".equals(lang)) return "இதயவியல் (Cardiology)";
            if ("te".equals(lang)) return "కార్డియాలజీ (Cardiology)";
        }
        if ("Orthopedics".equalsIgnoreCase(dept)) {
            if ("hi".equals(lang)) return "अस्थि रोग (Orthopedics)";
            if ("bn".equals(lang)) return "অস্থিরোগ (Orthopedics)";
            if ("ta".equals(lang)) return "எலும்பியல் (Orthopedics)";
            if ("te".equals(lang)) return "ఆర్థోపెడిక్స్ (Orthopedics)";
        }
        if ("Neurology".equalsIgnoreCase(dept)) {
            if ("hi".equals(lang)) return "तंत्रिका रोग (Neurology)";
            if ("bn".equals(lang)) return "স্নায়ুরোগ (Neurology)";
            if ("ta".equals(lang)) return "நரம்பியல் (Neurology)";
            if ("te".equals(lang)) return "న్యూరాలజీ (Neurology)";
        }
        if ("Dermatology".equalsIgnoreCase(dept)) {
            if ("hi".equals(lang)) return "त्वचा रोग (Dermatology)";
            if ("bn".equals(lang)) return "চর্মরোগ (Dermatology)";
            if ("ta".equals(lang)) return "தோல் மருத்துவம் (Dermatology)";
            if ("te".equals(lang)) return "డెర్మటాలజీ (Dermatology)";
        }
        if ("Pediatrics".equalsIgnoreCase(dept)) {
            if ("hi".equals(lang)) return "बाल रोग (Pediatrics)";
            if ("bn".equals(lang)) return "শিশুবিজ্ঞান (Pediatrics)";
            if ("ta".equals(lang)) return "குழந்தை மருத்துவம் (Pediatrics)";
            if ("te".equals(lang)) return "పిడియాట్రిక్స్ (Pediatrics)";
        }
        if ("General Medicine".equalsIgnoreCase(dept) || "Medicine".equalsIgnoreCase(dept)) {
            if ("hi".equals(lang)) return "सामान्य चिकित्सा (General Medicine)";
            if ("bn".equals(lang)) return "সাধারণ চিকিৎসা (General Medicine)";
            if ("ta".equals(lang)) return "பொது மருத்துவம் (General Medicine)";
            if ("te".equals(lang)) return "జనరల్ మెడిసిన్ (General Medicine)";
        }
        return dept;
    }

    private String getAvailableDocsListTranslation(String lang) {
        List<Doctor> allDocs = doctorRepository.findAll();
        List<Long> allDocUserIds = allDocs.stream().filter(d -> d.getUserId() != null).map(Doctor::getUserId).collect(Collectors.toList());
        List<User> allDocUsers = userRepository.findAllById(allDocUserIds);
        StringBuilder sb = new StringBuilder();
        int displayed = 0;
        for (Doctor doc : allDocs) {
            if (displayed >= 5) break;
            User u = allDocUsers.stream().filter(usr -> usr.getId().equals(doc.getUserId())).findFirst().orElse(null);
            if (u != null) {
                String translatedSpec = translateDept(doc.getSpecialization(), lang);
                sb.append(String.format("• %s (%s) - Fee: ₹%.1f\n", ensureSingleDrPrefix(u.getName()), translatedSpec, doc.getConsultationFee()));
                displayed++;
            }
        }
        return sb.toString();
    }

    private String getSpecialistDocsListTranslation(String dept, String lang) {
        String specSearch = "";
        if (dept != null) {
            String lower = dept.toLowerCase();
            if (lower.contains("cardio") || lower.contains("heart")) specSearch = "cardio";
            else if (lower.contains("ortho") || lower.contains("bone")) specSearch = "ortho";
            else if (lower.contains("neuro") || lower.contains("brain")) specSearch = "neuro";
            else if (lower.contains("skin") || lower.contains("derma")) specSearch = "derma";
            else if (lower.contains("child") || lower.contains("pediat")) specSearch = "pediat";
            else if (lower.contains("general") || lower.contains("medicine")) specSearch = "general";
        }
        List<Doctor> deptDocs = doctorRepository.findBySpecializationContainingIgnoreCase(specSearch);
        List<Long> deptDocUserIds = deptDocs.stream().filter(d -> d.getUserId() != null).map(Doctor::getUserId).collect(Collectors.toList());
        List<User> deptDocUsers = userRepository.findAllById(deptDocUserIds);
        StringBuilder sb = new StringBuilder();
        int displayed = 0;
        for (Doctor doc : deptDocs) {
            User u = deptDocUsers.stream().filter(usr -> usr.getId().equals(doc.getUserId())).findFirst().orElse(null);
            if (u != null) {
                String translatedSpec = translateDept(doc.getSpecialization(), lang);
                sb.append(String.format("• %s (%s) - Fee: ₹%.1f\n", ensureSingleDrPrefix(u.getName()), translatedSpec, doc.getConsultationFee()));
                displayed++;
            }
        }
        if (displayed == 0) {
            if ("hi".equals(lang)) sb.append("• इस विभाग के लिए वर्तमान में कोई विशेषज्ञ सूचीबद्ध नहीं हैं।\n");
            else if ("bn".equals(lang)) sb.append("• এই বিভাগের জন্য বর্তমানে কোনো বিশেষজ্ঞ তালিকাভুক্ত নেই।\n");
            else if ("ta".equals(lang)) sb.append("• இந்தத் துறையில் தற்போது நிபுணர்கள் யாரும் பட்டியலிடப்படவில்லை.\n");
            else if ("te".equals(lang)) sb.append("• ఈ విభాగానికి ప్రస్తుతం నిపుణులు ఎవరూ జాబితా చేయబడలేదు.\n");
        }
        return sb.toString();
    }

    private String translateToLanguage(String text, String lang) {
        if (lang == null || lang.trim().isEmpty() || lang.startsWith("en")) {
            return text;
        }
        
        String cleanLang = lang.trim().toLowerCase();

        // 1. Interactive typing wizard translations
        if (text.startsWith("Please select a medical department specialization:")) {
            if (cleanLang.startsWith("hi")) return "कृपया एक चिकित्सा विभाग विशेषज्ञता का चयन करें:";
            if (cleanLang.startsWith("bn")) return "দয়া করে একটি মেডিকেল বিভাগের বিশেষত্ব নির্বাচন করুন:";
            if (cleanLang.startsWith("ta")) return "தயவுசெய்து ஒரு மருத்துவத் துறை நிபுணத்துவத்தைத் தேர்ந்தெடுக்கவும்:";
            if (cleanLang.startsWith("te")) return "దయచేసి వైద్య విభాగం స్పెషలైజేషన్‌ను ఎంచుకోండి:";
        }
        if (text.startsWith("Great! Here are the available doctors for")) {
            if (cleanLang.startsWith("hi")) return text.replace("Great! Here are the available doctors for", "बहुत बढ़िया! यहाँ उपलब्ध डॉक्टर हैं")
                                                        .replace("Please select one to book an appointment:", "कृपया अपॉइंटमेंट बुक करने के लिए एक का चयन करें:");
            if (cleanLang.startsWith("bn")) return text.replace("Great! Here are the available doctors for", "চমৎকার! এখানে উপলব্ধ ডাক্তাররা আছেন")
                                                        .replace("Please select one to book an appointment:", "অনুগ্রহ করে অ্যাপয়েন্টমেন্ট বুক করার জন্য একটি নির্বাচন করুন:");
            if (cleanLang.startsWith("ta")) return text.replace("Great! Here are the available doctors for", "மிக நன்று! இதோ கிடைக்கக்கூடிய மருத்துவர்கள்")
                                                        .replace("Please select one to book an appointment:", "தயவுசெய்து சந்திப்பை முன்பதிவு செய்ய ஒருவரைத் தேர்ந்தெடுக்கவும்:");
            if (cleanLang.startsWith("te")) return text.replace("Great! Here are the available doctors for", "చాలా మంచిది! ఇక్కడ అందుబాటులో ఉన్న వైద్యులు ఉన్నారు")
                                                        .replace("Please select one to book an appointment:", "అపాయింట్‌మెంట్ బుక్ చేయడానికి దయచేసి ఒకరిని ఎంచుకోండి:");
        }
        if (text.startsWith("Great! Here are the available doctors in")) {
            String dept = "";
            if (text.contains("in ") && text.contains(". Please")) {
                int idxStart = text.indexOf("in ") + 3;
                int idxEnd = text.indexOf(". Please");
                if (idxEnd > idxStart) {
                    dept = text.substring(idxStart, idxEnd).trim();
                }
            }
            String transDept = translateDept(dept, cleanLang.substring(0, 2));
            if (cleanLang.startsWith("hi")) {
                return "बहुत बढ़िया! यहाँ " + transDept + " में उपलब्ध डॉक्टर हैं। कृपया एक डॉक्टर का चयन करें:";
            }
            if (cleanLang.startsWith("bn")) {
                return "চমৎকার! এখানে " + transDept + "-এ উপলব্ধ ডাক্তাররা আছেন। অনুগ্রহ করে একজন ডাক্তার নির্বাচন করুন:";
            }
            if (cleanLang.startsWith("ta")) {
                return "மிக நன்று! இதோ " + transDept + " பிரிவில் கிடைக்கக்கூடிய மருத்துவர்கள். தயவுசெய்து ஒரு மருத்துவரைத் தேர்ந்தெடுக்கவும்:";
            }
            if (cleanLang.startsWith("te")) {
                return "చాలా మంచిది! ఇక్కడ " + transDept + " లో అందుబాటులో ఉన్న వైద్యులు ఉన్నారు. దయచేసి ఒక వైద్యుడిని ఎంచుకోండి:";
            }
        }
        if (text.startsWith("Please choose a date and time slot for")) {
            String docName = "";
            if (text.contains("with ")) {
                int idxStart = text.indexOf("with ") + 5;
                int idxEnd = text.endsWith(":") ? text.length() - 1 : text.length();
                if (idxEnd > idxStart) {
                    docName = text.substring(idxStart, idxEnd).trim();
                }
            }
            if (cleanLang.startsWith("hi")) {
                return "कृपया " + docName + " के साथ अपने अपॉइंटमेंट के लिए एक तिथि और समय स्लॉट चुनें:";
            }
            if (cleanLang.startsWith("bn")) {
                return "অনুগ্রহ করে " + docName + " এর সাথে আপনার অ্যাপয়েন্টমেন্টের জন্য একটি তারিখ এবং সময় চয়ন করুন:";
            }
            if (cleanLang.startsWith("ta")) {
                return "தயவுசெய்து " + docName + " உடனான உங்கள் சந்திப்பிற்கான தேதி மற்றும் நேரத்தைத் தேர்வுசெய்யவும்:";
            }
            if (cleanLang.startsWith("te")) {
                return "దయచేసి " + docName + " తో మీ అపాయింట్‌మెంట్‌ కోసం తేదీ మరియు సమయాన్ని ఎంచుకోండి:";
            }
        }
        if (text.startsWith("Please review the details below and confirm your appointment:")) {
            if (cleanLang.startsWith("hi")) return "कृपया नीचे दिए गए विवरण की समीक्षा करें और अपने अपॉइंटमेंट की पुष्टि करें:";
            if (cleanLang.startsWith("bn")) return "দয়া করে নিচের বিবরণগুলি পর্যালোচনা করুন এবং আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত করুন:";
            if (cleanLang.startsWith("ta")) return "தயவுசெய்து கீழே உள்ள விவரங்களை மதிப்பாய்வு செய்து உங்கள் சந்திப்பை உறுதிப்படுத்தவும்:";
            if (cleanLang.startsWith("te")) return "దయచేసి క్రింది వివరాలను పరిశీలించి, మీ అపాయింట్‌మెంట్‌ను ధృవీకరించండి:";
        }
        if (text.startsWith("Please review the details and click 'Confirm' to finalize your booking:")) {
            if (cleanLang.startsWith("hi")) return "कृपया विवरणों की समीक्षा करें और अपनी बुकिंग को अंतिम रूप देने के लिए 'Confirm' पर क्लिक करें:";
            if (cleanLang.startsWith("bn")) return "অনুগ্রহ করে বিশদ পর্যালোচনা করুন এবং আপনার বুকিং চূড়ান্ত করতে 'Confirm' এ ক্লিক করুন:";
            if (cleanLang.startsWith("ta")) return "தயவுசெய்து விவரங்களை மதிப்பாய்வு செய்து, உங்கள் முன்பதிவை இறுதி செய்ய 'Confirm' ஐக் கிளிக் செய்யவும்:";
            if (cleanLang.startsWith("te")) return "దయచేసి వివరాలను పరిశీలించి, మీ బుకింగ్‌ను ఖరారు చేయడానికి 'Confirm' పై క్లిక్ చేయండి:";
        }
        if (text.startsWith("🎉 Appointment Booked Successfully!")) {
            if (cleanLang.startsWith("hi")) return text.replace("🎉 Appointment Booked Successfully!", "🎉 अपॉइंटमेंट सफलतापूर्वक बुक हो गया!");
            if (cleanLang.startsWith("bn")) return text.replace("🎉 Appointment Booked Successfully!", "🎉 অ্যাপয়েন্টমেন্ট সফলভাবে বুক করা হয়েছে!");
            if (cleanLang.startsWith("ta")) return text.replace("🎉 Appointment Booked Successfully!", "🎉 சந்திப்பு வெற்றிகரமாக முன்பதிவு செய்யப்பட்டது!");
            if (cleanLang.startsWith("te")) return text.replace("🎉 Appointment Booked Successfully!", "🎉 అపాయింట్‌మెంట్ విజయవంతంగా బుక్ చేయబడింది!");
        }
        if (text.startsWith("Booking cancelled. How else can I help you today?")) {
            if (cleanLang.startsWith("hi")) return "बुकिंग रद्द कर दी गई। मैं आज आपकी और कैसे मदद कर सकता हूँ?";
            if (cleanLang.startsWith("bn")) return "বুকিং বাতিল করা হয়েছে। আজ আমি আপনাকে আর কীভাবে সাহায্য করতে পারি?";
            if (cleanLang.startsWith("ta")) return "முன்பதிவு ரத்து செய்யப்பட்டது. இன்று நான் உங்களுக்கு வேறு எவ்வாறு உதவ முடியும்?";
            if (cleanLang.startsWith("te")) return "బుకింగ్ రద్దు చేయబడింది. ఈరోజు నేను మీకు ఇంకా ఎలా సహాయం చేయగలను?";
        }

        
        // Hindi Translation Mapping
        if (cleanLang.startsWith("hi")) {
            if (text.startsWith("Welcome to the CityHospital AI Assistant")) {
                return "सिटीहॉस्पिटल एआई सहायक में आपका स्वागत है। मैं आज आपकी कैसे मदद कर सकता हूँ? आप:\n\n"
                     + "1. अपॉइंटमेंट बुक कर सकते हैं (जैसे, \"डॉ. अमित के साथ अपॉइंटमेंट बुक करें\")\n"
                     + "2. अपने अपॉइंटमेंट देख सकते हैं (\"मेरे अपॉइंटमेंट दिखाएं\")\n"
                     + "3. मेडिकल रिकॉर्ड और नुस्खे देख सकते हैं (\"मेरे रिकॉर्ड दिखाएं\")\n"
                     + "4. बिल और इनवॉइस देख सकते हैं (\"मेरे बिल दिखाएं\")";
            }
            if (text.contains("is not registered or currently available")) {
                String docName = "";
                if (text.contains("Dr. ")) {
                    int idxStart = text.indexOf("Dr. ");
                    int idxEnd = text.indexOf(" is not");
                    if (idxEnd > idxStart) {
                        docName = text.substring(idxStart, idxEnd).trim();
                    }
                }
                return "क्षमा करें, " + docName + " सिटीहॉस्पिटल में पंजीकृत या वर्तमान में उपलब्ध नहीं हैं।\n\n"
                     + "यहाँ हमारे सक्रिय विशेषज्ञ डॉक्टर हैं जो परामर्श के लिए उपलब्ध हैं:\n\n"
                     + getAvailableDocsListTranslation("hi")
                     + "\nबुक करने के लिए, कृपया कहें: \"कल सुबह 10:30 बजे डॉ. <नाम> के साथ अपॉइंटमेंट बुक करें\"।";
            }
            if (text.contains("Based on the symptoms you described")) {
                String dept = "";
                if (text.contains("our ") && text.contains(" department")) {
                    int idxStart = text.indexOf("our ") + 4;
                    int idxEnd = text.indexOf(" department");
                    if (idxEnd > idxStart) {
                        dept = text.substring(idxStart, idxEnd).trim();
                    }
                }
                String translatedDept = translateDept(dept, "hi");
                return "🩺 आपके द्वारा बताए गए लक्षणों के आधार पर, हम हमारे " + translatedDept + " विभाग से परामर्श करने की सलाह देते हैं।\n\n"
                     + "यहाँ हमारे उपलब्ध विशेषज्ञ हैं जो आपकी मदद कर सकते हैं:\n\n"
                     + getSpecialistDocsListTranslation(dept, "hi")
                     + "\nक्या आप उनमें से किसी के साथ अपॉइंटमेंट बुक करना चाहते हैं? बस कहें: \"डॉ. <नाम> के साथ अपॉइंटमेंट बुक करें\"।";
            }
            if (text.contains("Sure! I can help you book")) {
                return "बिल्कुल! मैं अपॉइंटमेंट बुक करने में आपकी मदद कर सकता हूँ। हमारे उपलब्ध विशेषज्ञों के आधार पर:\n\n"
                     + getAvailableDocsListTranslation("hi")
                     + "\nबुक करने के लिए, कृपया कहें: \"कल सुबह 10:30 बजे डॉ. <नाम> के साथ अपॉइंटमेंट बुक करें\"।";
            }
            if (text.contains("Here are your active appointments")) {
                return text.replace("Here are your active appointments:", "यहाँ आपके सक्रिय अपॉइंटमेंट हैं:")
                           .replace("Appointment on ", "अपॉइंटमेंट ")
                           .replace(" at ", " बजे, ")
                           .replace("Status:", "स्थिति:")
                           .replace("Reason:", "कारण:");
            }
            if (text.contains("Here is your medical history")) {
                return text.replace("Here is your medical history:", "यहाँ आपका चिकित्सा इतिहास है:")
                           .replace("Record on ", "रिकॉर्ड दिनांक ")
                           .replace("Diagnosis: ", "निदान: ")
                           .replace("Notes: ", "टिप्पणी: ")
                           .replace("Prescriptions:", "नुस्खे:")
                           .replace("Medicine: ", "दवा: ")
                           .replace("Dosage: ", "खुराक: ")
                           .replace("Duration: ", "अवधि: ");
            }
            if (text.contains("Here are your active invoices")) {
                return text.replace("Here are your active invoices:", "यहाँ आपके सक्रिय बिल/इनवॉइस हैं:")
                           .replace("Bill ID: ", "बिल आईडी: ")
                           .replace("Amount: ", "राशि: ")
                           .replace("Status: ", "स्थिति: ")
                           .replace("Issued on: ", "जारी दिनांक: ");
            }
            if (text.contains("You have no active appointments")) {
                return "सिटी हॉस्पिटल में आपका कोई सक्रिय अपॉइंटमेंट निर्धारित नहीं है।";
            }
            if (text.contains("You don't have any medical records")) {
                return "आपका कोई चिकित्सा इतिहास या रिकॉर्ड नहीं मिला।";
            }
            if (text.contains("You have no invoices or bills")) {
                return "आपका कोई बकाया बिल या इनवॉइस नहीं है।";
            }
        }
        
        // Bengali Translation Mapping
        if (cleanLang.startsWith("bn")) {
            if (text.startsWith("Welcome to the CityHospital AI Assistant")) {
                return "সিটিহসপিটাল এআই সহকারীতে আপনাকে স্বাগতম। আমি আজ আপনাকে কীভাবে সাহায্য করতে পারি? আপনি:\n\n"
                     + "1. অ্যাপয়েন্টমেন্ট বুক করতে পারেন (যেমন, \"ডাঃ অমিতের সাথে অ্যাপয়েন্টমেন্ট বুক করুন\")\n"
                     + "2. আপনার অ্যাপয়েন্টমেন্ট দেখতে পারেন (\"আমার অ্যাপয়েন্টমেন্ট দেখান\")\n"
                     + "3. মেডিকেল রেকর্ড এবং প্রেসক্রিপশন দেখতে পারেন (\"আমার রেকর্ড দেখান\")\n"
                     + "4. বিল এবং ইনভয়েস দেখতে পারেন (\"আমার বিল দেখান\")";
            }
            if (text.contains("is not registered or currently available")) {
                String docName = "";
                if (text.contains("Dr. ")) {
                    int idxStart = text.indexOf("Dr. ");
                    int idxEnd = text.indexOf(" is not");
                    if (idxEnd > idxStart) {
                        docName = text.substring(idxStart, idxEnd).trim();
                    }
                }
                return "দুঃখিত, " + docName + " সিটিহসপিটালে নিবন্ধিত বা বর্তমানে উপলব্ধ নেই।\n\n"
                     + "পরামর্শের জন্য উপলব্ধ আমাদের सक्रिय বিশেষজ্ঞ ডাক্তাররা এখানে আছেন:\n\n"
                     + getAvailableDocsListTranslation("bn")
                     + "\nবুক করতে, দয়া করে বলুন: \"আগামীকাল সকাল ১০:৩০ টায় ডাঃ <নাম> এর সাথে অ্যাপয়েন্টমেন্ট বুক করুন\"।";
            }
            if (text.contains("Based on the symptoms you described")) {
                String dept = "";
                if (text.contains("our ") && text.contains(" department")) {
                    int idxStart = text.indexOf("our ") + 4;
                    int idxEnd = text.indexOf(" department");
                    if (idxEnd > idxStart) {
                        dept = text.substring(idxStart, idxEnd).trim();
                    }
                }
                String translatedDept = translateDept(dept, "bn");
                return "🩺 আপনার বর্ণিত লক্ষণগুলির উপর ভিত্তি করে, আমরা আমাদের " + translatedDept + " বিভাগের সাথে পরামর্শ করার পরামর্শ দিচ্ছি।\n\n"
                     + "আপনাকে সাহায্য করার জন্য আমাদের উপলব্ধ বিশেষজ্ঞরা এখানে আছেন:\n\n"
                     + getSpecialistDocsListTranslation(dept, "bn")
                     + "\nআপনি কি তাদের কারও সাথে অ্যাপয়েন্টমেন্ট বুক করতে চান? শুধু বলুন: \"ডাঃ <নাম> এর সাথে অ্যাপয়েন্টমেন্ট বুক করুন\"।";
            }
            if (text.contains("Sure! I can help you book")) {
                return "অবশ্যই! আমি আপনাকে অ্যাপয়েন্টমেন্ট বুক করতে সাহায্য করতে পারি। আমাদের উপলব্ধ বিশেষজ্ঞদের উপর ভিত্তি করে:\n\n"
                     + getAvailableDocsListTranslation("bn")
                     + "\nবুক করতে, দয়া করে বলুন: \"আগামীকাল সকাল ১০:৩০ টায় ডাঃ <নাম> এর সাথে অ্যাপয়েন্টমেন্ট বুক করুন\"।";
            }
            if (text.contains("Here are your active appointments")) {
                return text.replace("Here are your active appointments:", "এখানে আপনার সক্রিয় অ্যাপয়েন্টমেন্টগুলি রয়েছে:")
                           .replace("Appointment on ", "অ্যাপয়েন্টমেন্ট ")
                           .replace(" at ", " টায়, ")
                           .replace("Status:", "অবস্থা:")
                           .replace("Reason:", "কারণ:");
            }
            if (text.contains("Here is your medical history")) {
                return text.replace("Here is your medical history:", "এখানে আপনার চিকিৎসা ইতিহাস রয়েছে:")
                           .replace("Record on ", "রেকর্ড তারিখ ")
                           .replace("Diagnosis: ", "রোগ নির্ণয়: ")
                           .replace("Notes: ", "মন্তব্য: ")
                           .replace("Prescriptions:", "প্রেসক্রিপশন:")
                           .replace("Medicine: ", "ওষুধ: ")
                           .replace("Dosage: ", "মাত্রা: ")
                           .replace("Duration: ", "সময়কাল: ");
            }
            if (text.contains("Here are your active invoices")) {
                return text.replace("Here are your active invoices:", "এখানে আপনার সক্রিয় বিল/ইনভয়েস রয়েছে:")
                           .replace("Bill ID: ", "বিল আইডি: ")
                           .replace("Amount: ", "পরিমাণ: ")
                           .replace("Status: ", "অবস্থা: ")
                           .replace("Issued on: ", "ইস্যুর তারিখ: ");
            }
            if (text.contains("You have no active appointments")) {
                return "সিটি হসপিটালে আপনার কোনো সক্রিয় অ্যাপয়েন্টমেন্ট নির্ধারিত নেই।";
            }
            if (text.contains("You don't have any medical records")) {
                return "আপনার কোনো চিকিৎসা ইতিহাস বা প্রেসক্রিপশন রেকর্ড পাওয়া যায়নি।";
            }
            if (text.contains("You have no invoices or bills")) {
                return "আপনার কোনো বকেয়া বিল বা ইনভয়েস নেই।";
            }
        }
        
        // Tamil Translation Mapping
        if (cleanLang.startsWith("ta")) {
            if (text.startsWith("Welcome to the CityHospital AI Assistant")) {
                return "சிட்டி ஹாஸ்பிடல் AI உதவிக்கு உங்களை வரவேற்கிறோம். இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்? நீங்கள்:\n\n"
                     + "1. சந்திப்பை முன்பதிவு செய்யலாம் (எ.கா., \"டாக்டர் அமித்துடன் சந்திப்பை முன்பதிவு செய்\")\n"
                     + "2. உங்கள் சந்திப்புகளைப் பார்க்கலாம் (\"எனது சந்திப்புகளைக் காட்டு\")\n"
                     + "3. மருத்துவ பதிவுகள் மற்றும் மருந்துச் சீட்டுகளைப் பார்க்கலாம் (\"எனது பதிவுகளைக் காட்டு\")\n"
                     + "4. பில்கள் மற்றும் இன்வாய்ஸ்கள் சரிபார்க்கலாம் (\"எனது பில்களைக் காட்டு\")";
            }
            if (text.contains("is not registered or currently available")) {
                String docName = "";
                if (text.contains("Dr. ")) {
                    int idxStart = text.indexOf("Dr. ");
                    int idxEnd = text.indexOf(" is not");
                    if (idxEnd > idxStart) {
                        docName = text.substring(idxStart, idxEnd).trim();
                    }
                }
                return "மன்னிக்கவும், " + docName + " சிட்டி ஹாஸ்பிடலில் பதிவு செய்யப்படவில்லை அல்லது தற்போது கிடைக்கவில்லை.\n\n"
                     + "ஆலோசனைக்கு கிடைக்கக்கூடிய எங்கள் செயலில் உள்ள நிபுணர் மருத்துவர்கள் இதோ:\n\n"
                     + getAvailableDocsListTranslation("ta")
                     + "\nமுன்பதிவு செய்ய, தயவுசெய்து சொல்லவும்: \"நாளை காலை 10:30 மணிக்கு டாக்டர் <பெயர்> உடன் சந்திப்பை முன்பதிவு செய்\".";
            }
            if (text.contains("Based on the symptoms you described")) {
                String dept = "";
                if (text.contains("our ") && text.contains(" department")) {
                    int idxStart = text.indexOf("our ") + 4;
                    int idxEnd = text.indexOf(" department");
                    if (idxEnd > idxStart) {
                        dept = text.substring(idxStart, idxEnd).trim();
                    }
                }
                String translatedDept = translateDept(dept, "ta");
                return "🩺 நீங்கள் விவரித்த அறிகுறிகளின் அடிப்படையில், எங்கள் " + translatedDept + " துறையை அணுக பரிந்துரைக்கிறோம்.\n\n"
                     + "உங்களுக்கு உதவக்கூடிய எங்கள் நிபுணர்கள் இதோ:\n\n"
                     + getSpecialistDocsListTranslation(dept, "ta")
                     + "\nஅவர்களில் யாருடனாவது சந்திப்பை முன்பதிவு செய்ய விரும்புகிறீர்களா? எளிய முறையில் சொல்லவும்: \"டாக்டர் <பெயர்> உடன் சந்திப்பை முன்பதிவு செய்\".";
            }
            if (text.contains("Sure! I can help you book")) {
                return "நிச்சயமாக! சந்திப்பை முன்பதிவு செய்ய நான் உங்களுக்கு உதவ முடியும். கிடைக்கக்கூடிய எங்கள் நிபுணர்களின் விவரம் இதோ:\n\n"
                     + getAvailableDocsListTranslation("ta")
                     + "\nமுன்பதிவு செய்ய, தயவுசெய்து சொல்லவும்: \"நாளை காலை 10:30 மணிக்கு டாக்டர் <பெயர்> உடன் சந்திப்பை முன்பதிவு செய்\".";
            }
            if (text.contains("Here are your active appointments")) {
                return text.replace("Here are your active appointments:", "இதோ உங்கள் செயலில் உள்ள சந்திப்புகள்:")
                           .replace("Appointment on ", "சந்திப்பு தேதி ")
                           .replace(" at ", " நேரம் ")
                           .replace("Status:", "நிலை:")
                           .replace("Reason:", "காரணம்:");
            }
            if (text.contains("Here is your medical history")) {
                return text.replace("Here is your medical history:", "இதோ உங்கள் மருத்துவ வரலாறு:")
                           .replace("Record on ", "பதிவு தேதி ")
                           .replace("Diagnosis: ", "நோய் கண்டறிதல்: ")
                           .replace("Notes: ", "குறிப்புகள்: ")
                           .replace("Prescriptions:", "மருந்துச்சீட்டுகள்:")
                           .replace("Medicine: ", "மருந்து: ")
                           .replace("Dosage: ", "அளவு: ")
                           .replace("Duration: ", "கால அளவு: ");
            }
            if (text.contains("Here are your active invoices")) {
                return text.replace("Here are your active invoices:", "இதோ உங்கள் செயலில் உள்ள இன்வாய்ஸ்கள்/பில்கள்:")
                           .replace("Bill ID: ", "பில் ஐடி: ")
                           .replace("Amount: ", "தொகை: ")
                           .replace("Status: ", "நிலை: ")
                           .replace("Issued on: ", "வழங்கப்பட்ட தேதி: ");
            }
            if (text.contains("You have no active appointments")) {
                return "சிட்டி ஹாஸ்பிடலில் உங்களுக்கு செயலில் உள்ள சந்திப்புகள் எதுவும் முன்பதிவு செய்யப்படவில்லை.";
            }
            if (text.contains("You don't have any medical records")) {
                return "உங்களுக்கு மருத்துவ பதிவுகள் அல்லது மருந்துச்சீட்டு விவரங்கள் எதுவும் இல்லை.";
            }
            if (text.contains("You have no invoices or bills")) {
                return "உங்களுக்கு செலுத்த வேண்டிய பில்கள் அல்லது இன்வாய்ஸ்கள் எதுவும் இல்லை.";
            }
        }

        // Telugu Translation Mapping
        if (cleanLang.startsWith("te")) {
            if (text.startsWith("Welcome to the CityHospital AI Assistant")) {
                return "సిటీ హాస్పిటల్ AI అసిస్టెంట్‌కి స్వాగతం. ఈరోజు నేను మీకు ఎలా సహాయం చేయగలను? మీరు:\n\n"
                     + "1. అపాయింట్‌మెంట్ బుక్ చేసుకోవచ్చు (ఉదా., \"డాక్టర్ అమిత్‌తో అపాయింట్‌మెంట్ బుక్ చేయండి\")\n"
                     + "2. మీ అపాయింట్‌మెంట్‌లను చూడవచ్చు (\"నా అపాయింట్‌మెంట్‌లను చూపించు\")\n"
                     + "3. వైద్య రికార్డులు & ప్రిస్క్రిప్షన్‌లను చూడవచ్చు (\"నా రికార్డులను చూపించు\")\n"
                     + "4. బిల్లులు & ఇన్‌వాయిస్‌లను తనిఖీ చేయవచ్చు (\"నా బిల్లులను చూపించు\")";
            }
            if (text.contains("is not registered or currently available")) {
                String docName = "";
                if (text.contains("Dr. ")) {
                    int idxStart = text.indexOf("Dr. ");
                    int idxEnd = text.indexOf(" is not");
                    if (idxEnd > idxStart) {
                        docName = text.substring(idxStart, idxEnd).trim();
                    }
                }
                return "క్షమించండి, " + docName + " సిటీ హాస్పిటల్‌లో రిజిస్టర్ కాలేదు లేదా ప్రస్తుతం అందుబాటులో లేరు.\n\n"
                     + "సంప్రదింపుల కోసం అందుబాటులో ఉన్న మా క్రియాశీల నిపుణుల వైద్యులు ఇక్కడ ఉన్నారు:\n\n"
                     + getAvailableDocsListTranslation("te")
                     + "\nబుక్ చేయడానికి, దయచేసి ఇలా చెప్పండి: \"రేపు ఉదయం 10:30 గంటలకు డాక్టర్ <పేరు> తో అపాయింట్‌మెంట్ బుక్ చేయండి\".";
            }
            if (text.contains("Based on the symptoms you described")) {
                String dept = "";
                if (text.contains("our ") && text.contains(" department")) {
                    int idxStart = text.indexOf("our ") + 4;
                    int idxEnd = text.indexOf(" department");
                    if (idxEnd > idxStart) {
                        dept = text.substring(idxStart, idxEnd).trim();
                    }
                }
                String translatedDept = translateDept(dept, "te");
                return "🩺 మీరు వివరించిన లక్షణాల ఆధారంగా, మేము మా " + translatedDept + " విభాగాన్ని సంప్రదించాల్సిందిగా సిఫార్సు చేస్తున్నాము.\n\n"
                     + "మీకు సహాయం చేయగల మా అందుబాటులో ఉన్న నిపుణులు ఇక్కడ ఉన్నారు:\n\n"
                     + getSpecialistDocsListTranslation(dept, "te")
                     + "\nవారిలో ఎవరితోనైనా అపాయింట్‌మెంట్ బుక్ చేయాలనుకుంటున్నారా? కేవలం ఇలా చెప్పండి: \"డాక్టర్ <పేరు> తో అపాయింట్‌మెంట్ బుక్ చేయండి\".";
            }
            if (text.contains("Sure! I can help you book")) {
                return "తప్పకుండా! అపాయింట్‌మెంట్ బుక్ చేయడంలో నేను మీకు సహాయపడగలను. అందుబాటులో ఉన్న వైద్యుల వివరాలు ఇక్కడ ఉన్నాయి:\n\n"
                     + getAvailableDocsListTranslation("te")
                     + "\nబుక్ చేయడానికి, దయచేసి ఇలా చెప్పండి: \"రేపు ఉదయం 10:30 గంటలకు డాక్టర్ <పేరు> తో అపాయింట్‌మెంట్ బుక్ చేయండి\".";
            }
            if (text.contains("Here are your active appointments")) {
                return text.replace("Here are your active appointments:", "మీ క్రియాశీల అపాయింట్‌మెంట్‌లు ఇక్కడ ఉన్నాయి:")
                           .replace("Appointment on ", "అపాయింట్‌మెంట్ తేదీ ")
                           .replace(" at ", " సమయం ")
                           .replace("Status:", "స్థితి:")
                           .replace("Reason:", "కారణం:");
            }
            if (text.contains("Here is your medical history")) {
                return text.replace("Here is your medical history:", "మీ వైద్య చరిత్ర ఇక్కడ ఉంది:")
                           .replace("Record on ", "రికార్డు తేదీ ")
                           .replace("Diagnosis: ", "వ్యాధి నిర్ధారణ: ")
                           .replace("Notes: ", "గమనికలు: ")
                           .replace("Prescriptions:", "ప్రిస్క్రిప్షన్లు:")
                           .replace("Medicine: ", "మందు: ")
                           .replace("Dosage: ", "మోతాదు: ")
                           .replace("Duration: ", "వ్యవధి: ");
            }
            if (text.contains("Here are your active invoices")) {
                return text.replace("Here are your active invoices:", "మీ క్రియాశీల ఇన్‌వాయిస్‌లు ఇక్కడ ఉన్నాయి:")
                           .replace("Bill ID: ", "బిల్లు ఐడి: ")
                           .replace("Amount: ", "మొత్తం: ")
                           .replace("Status: ", "స్థితి: ")
                           .replace("Issued on: ", "జారీ చేసిన తేదీ: ");
            }
            if (text.contains("You have no active appointments")) {
                return "మీకు ఎలాంటి క్రియాశీల అపాయింట్‌మెంట్‌లు బుక్ చేయబడలేదు.";
            }
            if (text.contains("You don't have any medical records")) {
                return "మీ వైద్య రికార్డుల వివరాలు ఏవీ లభించలేదు.";
            }
            if (text.contains("You have no invoices or bills")) {
                return "మీకు ఎలాంటి బకాయి బిల్లులు లేవు.";
            }
        }
        
        return text;
    }

private String getSmartSimulatedReply(User patient, String contextData, String rawMsg, String language) {
        String msgLower = rawMsg.toLowerCase();
        
        // A. Analyze symptoms globally in their message (multilingual check!)
        String recommendedDept = "";
        String specSearch = "";
        if (msgLower.contains("neuro") || msgLower.contains("brain") || msgLower.contains("headache") || msgLower.contains("migraine") || msgLower.contains("dizzy") || msgLower.contains("neurology")
                || msgLower.contains("दिमाग") || msgLower.contains("सिरदर्द") || msgLower.contains("चक्कर")
                || msgLower.contains("মাথা") || msgLower.contains("মাথাব্যথা")
                || msgLower.contains("மூளை") || msgLower.contains("தலைவலி")
                || msgLower.contains("మెదడు") || msgLower.contains("తలనొప్పి")) {
            recommendedDept = "Neurology";
            specSearch = "neuro";
        } else if (msgLower.contains("cardio") || msgLower.contains("heart") || msgLower.contains("chest pain") || msgLower.contains("breathless") || msgLower.contains("cardiology")
                || msgLower.contains("हार्ट") || msgLower.contains("दिल") || msgLower.contains("छाती में दर्द") || msgLower.contains("छाती का दर्द")
                || msgLower.contains("হার্ট") || msgLower.contains("বুকের ব্যথা")
                || msgLower.contains("இதயம்") || msgLower.contains("நெஞ்சு வலி")
                || msgLower.contains("గుండె") || msgLower.contains("ఛాతి నొప్పి")) {
            recommendedDept = "Cardiology";
            specSearch = "cardio";
        } else if (msgLower.contains("ortho") || msgLower.contains("bone") || msgLower.contains("joint") || msgLower.contains("fracture") || msgLower.contains("knee") || msgLower.contains("orthopedics")
                || msgLower.contains("हड्डी") || msgLower.contains("जोड़") || msgLower.contains("टूटना") || msgLower.contains("घुटने")
                || msgLower.contains("হাড়") || msgLower.contains("জয়েন্ট") || msgLower.contains("হাঁটু")
                || msgLower.contains("எலும்பு") || msgLower.contains("மூட்டு")
                || msgLower.contains("ఎముక") || msgLower.contains("కీళ్ల")) {
            recommendedDept = "Orthopedics";
            specSearch = "ortho";
        } else if (msgLower.contains("skin") || msgLower.contains("derma") || msgLower.contains("rash") || msgLower.contains("acne") || msgLower.contains("itch") || msgLower.contains("dermatology")
                || msgLower.contains("त्वचा") || msgLower.contains("चर्म") || msgLower.contains("खुजली") || msgLower.contains("दाने")
                || msgLower.contains("ত্বক") || msgLower.contains("চুলকানি")
                || msgLower.contains("தோல்") || msgLower.contains("அரிப்பு")
                || msgLower.contains("చర్మం") || msgLower.contains("దురద")) {
            recommendedDept = "Dermatology";
            specSearch = "derma";
        } else if (msgLower.contains("child") || msgLower.contains("pediat") || msgLower.contains("baby") || msgLower.contains("kid") || msgLower.contains("infant") || msgLower.contains("pediatrics")
                || msgLower.contains("बच्चा") || msgLower.contains("शिशु")
                || msgLower.contains("বাচ্চা") || msgLower.contains("শিশু")
                || msgLower.contains("குழந்தை")
                || msgLower.contains("పిల్లల") || msgLower.contains("శిశువు")) {
            recommendedDept = "Pediatrics";
            specSearch = "pediat";
        }

        // B. Booking Action Trigger (multilingual!)
        boolean isBookingTrigger = msgLower.contains("book") || msgLower.contains("appointment") || msgLower.contains("schedule") || !recommendedDept.isEmpty()
                || msgLower.contains("बुक") || msgLower.contains("अपॉइंटमेंट")
                || msgLower.contains("অ্যাপয়েন্টমেন্ট")
                || msgLower.contains("பதிவு") || msgLower.contains("சந்திப்பு")
                || msgLower.contains("అపాయింట్‌మెంట్");

        if (isBookingTrigger) {
            // Find if the user mentioned any available doctor
            List<Doctor> allDocs = doctorRepository.findAll();
            List<Long> allDocUserIds = allDocs.stream().filter(d -> d.getUserId() != null).map(Doctor::getUserId).collect(Collectors.toList());
            List<User> allDocUsers = userRepository.findAllById(allDocUserIds);
            
            Doctor matchedDoc = matchDoctorInMessage(msgLower, allDocs, allDocUsers);
            String matchedDocName = "";
            if (matchedDoc != null) {
                User u = allDocUsers.stream().filter(usr -> usr.getId().equals(matchedDoc.getUserId())).findFirst().orElse(null);
                if (u != null) {
                    matchedDocName = ensureSingleDrPrefix(u.getName());
                }
            }
            
            // Try to parse a date (YYYY-MM-DD or word "today"/"tomorrow")
            String date = null;
            if (msgLower.contains("today") || msgLower.contains("आज") || msgLower.contains("আজ") || msgLower.contains("இன்று") || msgLower.contains("ఈరోజు")) {
                date = LocalDate.now().toString();
            } else if (msgLower.contains("tomorrow") || msgLower.contains("कल") || msgLower.contains("আগামীকাল") || msgLower.contains("நாளை") || msgLower.contains("రేపు")) {
                date = LocalDate.now().plusDays(1).toString();
            } else {
                // Find a date pattern in string like 2026-05-19
                java.util.regex.Matcher m = java.util.regex.Pattern.compile("\\d{4}-\\d{2}-\\d{2}").matcher(rawMsg);
                if (m.find()) {
                    date = m.group();
                } else {
                    date = LocalDate.now().plusDays(2).toString(); // default to 2 days later
                }
            }
            
            // Try to parse a time slot (e.g. 10:30 AM)
            String timeSlot = "10:30 AM"; // default slot
            java.util.regex.Matcher tm = java.util.regex.Pattern.compile("\\d{1,2}:\\d{2}\\s*(AM|PM|am|pm)").matcher(rawMsg);
            if (tm.find()) {
                timeSlot = tm.group().toUpperCase();
            }
            
            if (matchedDoc != null) {
                // Return structured JSON for auto-booking!
                String successTextEnglish = String.format("🎉 Appointment Booked Successfully via Voice/Chat AI! Your appointment with %s has been scheduled for %s at %s.",
                        matchedDocName, date, timeSlot);
                String successTextTranslated = translateToLanguage(successTextEnglish, language);
                
                return String.format(
                    "{\"type\":\"widget\",\"widgetType\":\"auto_book\",\"doctorName\":\"%s\",\"doctorId\":%d,\"date\":\"%s\",\"timeSlot\":\"%s\",\"text\":\"%s\"}",
                    matchedDocName, matchedDoc.getId(), date, timeSlot, successTextTranslated
                );
            } else {
                // Check if they tried to book a specific doctor that is not registered
                String requestedDoc = extractDoctorNameFromMessage(rawMsg);
                if (requestedDoc != null && !requestedDoc.isEmpty()) {
                    StringBuilder sb = new StringBuilder();
                    sb.append(String.format("Sorry, Dr. %s is not registered or currently available at CityHospital.\n\n", requestedDoc));
                    sb.append("Here are our active specialist doctors who are available for consultations:\n\n");
                    
                    int displayed = 0;
                    for (int i = 0; i < allDocs.size() && displayed < 5; i++) {
                        Doctor doc = allDocs.get(i);
                        User u = allDocUsers.stream().filter(usr -> usr.getId().equals(doc.getUserId())).findFirst().orElse(null);
                        if (u != null) {
                            sb.append(String.format("• %s (%s) - Fee: ₹%s\n", ensureSingleDrPrefix(u.getName()), doc.getSpecialization(), doc.getConsultationFee()));
                            displayed++;
                        }
                    }
                    sb.append("\nTo book, please say: \"Book an appointment with Dr. <Name> tomorrow at 10:30 AM\".");
                    return translateToLanguage(sb.toString(), language);
                }

                if (!recommendedDept.isEmpty()) {
                    // Retrieve only specialists in this department
                    List<Doctor> deptDocs = doctorRepository.findBySpecializationContainingIgnoreCase(specSearch);
                    List<Long> deptDocUserIds = deptDocs.stream().filter(d -> d.getUserId() != null).map(Doctor::getUserId).collect(Collectors.toList());
                    List<User> deptDocUsers = userRepository.findAllById(deptDocUserIds);
                    
                    StringBuilder sb = new StringBuilder();
                    sb.append(String.format("🩺 Based on the symptoms you described, we recommend consulting our %s department.\n\n", recommendedDept));
                    sb.append("Here are our available specialists who can help you:\n\n");
                    
                    int displayed = 0;
                    for (Doctor doc : deptDocs) {
                        User u = deptDocUsers.stream().filter(usr -> usr.getId().equals(doc.getUserId())).findFirst().orElse(null);
                        if (u != null) {
                            sb.append(String.format("• %s (Specialization: %s) - Consultation Fee: ₹%s\n", 
                                ensureSingleDrPrefix(u.getName()), doc.getSpecialization(), doc.getConsultationFee()));
                            displayed++;
                        }
                    }
                    if (displayed == 0) {
                        sb.append("• No specialist doctors are currently listed for this department, but you can book a consultation with our General Medicine team.\n");
                    }
                    sb.append("\nWould you like to book an appointment with any of them? Simply say: \"Book an appointment with Dr. <Name>\".");
                    return translateToLanguage(sb.toString(), language);
                } else {
                    // Ask them to specify a doctor
                    StringBuilder sb = new StringBuilder("Sure! I can help you book an appointment. Based on our available specialists:\n\n");
                    int displayed = 0;
                    for (int i = 0; i < allDocs.size() && displayed < 5; i++) {
                        Doctor doc = allDocs.get(i);
                        User u = allDocUsers.stream().filter(usr -> usr.getId().equals(doc.getUserId())).findFirst().orElse(null);
                        if (u != null) {
                            sb.append(String.format("• %s (%s) - Fee: ₹%s\n", ensureSingleDrPrefix(u.getName()), doc.getSpecialization(), doc.getConsultationFee()));
                            displayed++;
                        }
                    }
                    sb.append("\nTo book, please say something like: \"Book an appointment with Dr. <Name> tomorrow at 10:30 AM\".");
                    return translateToLanguage(sb.toString(), language);
                }
            }
        }
        
        // 2. Check if they want to view APPOINTMENTS (multilingual triggers!)
        boolean isShowAppointments = msgLower.contains("show my app") || msgLower.contains("view my app") || msgLower.contains("list my app") || msgLower.contains("my appointment")
                || msgLower.contains("अपॉइंटमेंट दिखाओ") || msgLower.contains("अपॉइंटमेंट दिखाएं") || msgLower.contains("मेरे अपॉइंटमेंट")
                || msgLower.contains("অ্যাপয়েন্টমেন্ট দেখান") || msgLower.contains("আমার অ্যাপয়েন্টমেন্ট")
                || msgLower.contains("எனது சந்திப்புகளைக் காட்டு") || msgLower.contains("சந்திப்புகளைக் காட்டு")
                || msgLower.contains("నా అపాయింట్‌మెంట్‌లను చూపించు") || msgLower.contains("అపాయింట్‌మెంట్‌లను చూపించు");
                
        if (isShowAppointments) {
            List<Appointment> appointments = appointmentRepository.findByPatientId(patient.getId());
            if (appointments.isEmpty()) {
                return translateToLanguage("You have no active appointments scheduled at CityHospital.", language);
            }
            StringBuilder sb = new StringBuilder("Here are your active appointments:\n\n");
            for (Appointment app : appointments) {
                sb.append(String.format("• Appointment on %s at %s. Status: `%s`. (Reason: %s)\n",
                    app.getAppointmentDate(), app.getTimeSlot(), app.getStatus(), app.getReason()));
            }
            return translateToLanguage(sb.toString(), language);
        }
        
        // 3. Check if they want to view MEDICAL RECORDS or PRESCRIPTIONS (multilingual triggers!)
        boolean isShowRecords = msgLower.contains("record") || msgLower.contains("report") || msgLower.contains("prescription") || msgLower.contains("medicine")
                || msgLower.contains("रिकॉर्ड") || msgLower.contains("दिखाओ") || msgLower.contains("नुस्खा") || msgLower.contains("दवा")
                || msgLower.contains("রেকর্ড") || msgLower.contains("রিপোর্ট") || msgLower.contains("ওষুধ")
                || msgLower.contains("பதிவு") || msgLower.contains("மருந்து")
                || msgLower.contains("రికార్డు") || msgLower.contains("మందులు");
                
        if (isShowRecords) {
            List<MedicalRecord> records = medicalRecordRepository.findByPatientId(patient.getId());
            if (records.isEmpty()) {
                return translateToLanguage("You don't have any medical records or prescription history on file.", language);
            }
            StringBuilder sb = new StringBuilder("Here is your medical history:\n\n");
            for (MedicalRecord rec : records) {
                sb.append(String.format("• Record on %s:\n  - Diagnosis: %s\n  - Notes: %s\n",
                    rec.getVisitDate(), rec.getDiagnosis(), rec.getNotes()));
                List<Prescription> prescriptions = prescriptionRepository.findByMedicalRecordId(rec.getId());
                if (!prescriptions.isEmpty()) {
                    sb.append("  - Prescriptions:\n");
                    for (Prescription pr : prescriptions) {
                        sb.append(String.format("    - Medicine: %s | Dosage: %s | Duration: %s\n",
                            pr.getMedicineName(), pr.getDosage(), pr.getDuration()));
                    }
                }
            }
            return translateToLanguage(sb.toString(), language);
        }
        
        // 4. Check if they want to view BILLS (multilingual triggers!)
        boolean isShowBills = msgLower.contains("bill") || msgLower.contains("invoice") || msgLower.contains("payment")
                || msgLower.contains("बिल") || msgLower.contains("इनवॉइस") || msgLower.contains("भुगतान")
                || msgLower.contains("বিল") || msgLower.contains("ইনভয়েস")
                || msgLower.contains("பில்") || msgLower.contains("இன்வாய்ஸ்")
                || msgLower.contains("బిల్లు") || msgLower.contains("ఇన్‌వాయిస్");
                
        if (isShowBills) {
            List<Bill> bills = billRepository.findByPatientId(patient.getId());
            if (bills.isEmpty()) {
                return translateToLanguage("You have no invoices or bills pending at CityHospital.", language);
            }
            StringBuilder sb = new StringBuilder("Here are your active invoices:\n\n");
            for (Bill b : bills) {
                sb.append(String.format("• Bill ID: %s - Amount: ₹%s | Status: `%s` | Issued on: %s\n",
                    b.getId(), b.getAmount(), b.getStatus(), b.getIssuedAt()));
            }
            return translateToLanguage(sb.toString(), language);
        }
        
        // Fallback friendly reply mapping to departments or general queries
        String fallbackEnglish = "Welcome to the CityHospital AI Assistant. How can I help you today? You can:\n\n"
             + "1. Book an appointment (e.g., \"Book appointment with Dr. Amit\")\n"
             + "2. View your appointments (\"Show my appointments\")\n"
             + "3. View medical records & prescriptions (\"Show my records\")\n"
             + "4. Check bills & invoices (\"Show my bills\")";
             
        return translateToLanguage(fallbackEnglish, language);
    }

    private String getCanonicalDepartment(String input) {
        if (input == null) return null;
        String clean = input.toLowerCase().trim();
        
        // Cardiology
        if (clean.contains("cardio") || clean.contains("heart") || clean.contains("हृदय") || clean.contains("हार्ट") 
            || clean.contains("হৃদরোগ") || clean.contains("হার্ট") 
            || clean.contains("இதயவியல்") || clean.contains("கார்டியா") || clean.contains("இதயம்")
            || clean.contains("కార్డియాలజీ") || clean.contains("గుండె")) {
            return "cardiology";
        }
        
        // Neurology
        if (clean.contains("neuro") || clean.contains("brain") || clean.contains("तंत्रिका") || clean.contains("न्यूरो")
            || clean.contains("স্নায়ু") || clean.contains("নিউরোলজি")
            || clean.contains("நரம்பியல்") || clean.contains("நியூரோ")
            || clean.contains("న్యూరాలజీ") || clean.contains("నరాల")) {
            return "neurology";
        }
        
        // Orthopedics
        if (clean.contains("ortho") || clean.contains("bone") || clean.contains("joint") || clean.contains("अस्थि") || clean.contains("ऑर्थो")
            || clean.contains("অস্থি") || clean.contains("অর্থোপেডিক") || clean.contains("হাড়")
            || clean.contains("எலும்பியல்") || clean.contains("ஆர்த்தோ") || clean.contains("எலும்பு")
            || clean.contains("ఆర్థోపెడిక్స్") || clean.contains("ఎముక")) {
            return "orthopedics";
        }
        
        // Dermatology
        if (clean.contains("derma") || clean.contains("skin") || clean.contains("त्वचा") || clean.contains("चर्म") || clean.contains("डर्मे")
            || clean.contains("চর্ম") || clean.contains("ডার্মাটোলজি") || clean.contains("ত্বক")
            || clean.contains("தோல்") || clean.contains("டெர்ம")
            || clean.contains("డెర్మటాలజీ") || clean.contains("చర్మ")) {
            return "dermatology";
        }
        
        // Pediatrics
        if (clean.contains("pediat") || clean.contains("child") || clean.contains("baby") || clean.contains("kid") || clean.contains("बाल रोग") || clean.contains("पीडिया")
            || clean.contains("শিশু") || clean.contains("পেডিয়াট্রিক") || clean.contains("বাচ্চা")
            || clean.contains("குழந்தை") || clean.contains("பீடியா")
            || clean.contains("పిడియాట్రిక్స్") || clean.contains("పిల్లల")) {
            return "pediatrics";
        }
        
        // General Medicine
        if (clean.contains("general") || clean.contains("medicine") || clean.contains("सामान्य") || clean.contains("मेडिसिन")
            || clean.contains("সাধারণ") || clean.contains("মেডিসিন")
            || clean.contains("பொது") || clean.contains("மருத்துவம்")
            || clean.contains("జనరల్") || clean.contains("మెడిసిన్")) {
            return "general medicine";
        }
        
        return null;
    }

    private Doctor matchDoctorInMessage(String msgLower, List<Doctor> allDocs, List<User> allDocUsers) {
        for (Doctor d : allDocs) {
            User u = allDocUsers.stream().filter(usr -> usr.getId().equals(d.getUserId())).findFirst().orElse(null);
            if (u == null) continue;
            String engName = ensureSingleDrPrefix(u.getName()).replace("Dr. ", "").toLowerCase();
            
            // English check
            if (msgLower.contains(engName)) return d;
            String[] parts = engName.split(" ");
            if (parts.length > 0 && !parts[0].trim().isEmpty() && msgLower.contains(parts[0].trim())) return d;
            if (parts.length > 1 && !parts[1].trim().isEmpty() && msgLower.contains(parts[1].trim())) return d;
            
            // Multilingual check based on doctor name
            if (engName.contains("amit")) {
                if (msgLower.contains("अमित") || msgLower.contains("অমিত") || msgLower.contains("அமித்") || msgLower.contains("அமித் ஷர்மா") || msgLower.contains("அமித் சர்மா") || msgLower.contains("అమిత్")) {
                    return d;
                }
            }
            if (engName.contains("priya")) {
                if (msgLower.contains("प्रिया") || msgLower.contains("প্রিয়া") || msgLower.contains("প্রিয়া") || msgLower.contains("பிரியா") || msgLower.contains("பிரியா ஜோஷி") || msgLower.contains("ప్రియా")) {
                    return d;
                }
            }
            if (engName.contains("ramesh")) {
                if (msgLower.contains("रमेश") || msgLower.contains("রমেশ") || msgLower.contains("ரமேஷ்") || msgLower.contains("ரமேஷ் தாஸ்") || msgLower.contains("రమేష్")) {
                    return d;
                }
            }
            if (engName.contains("sneha")) {
                if (msgLower.contains("स्नेहा") || msgLower.contains("स्रेहा") || msgLower.contains("স্নেহা") || msgLower.contains("சினேகா") || msgLower.contains("சிநேகா") || msgLower.contains("ஸ்னேகா") || msgLower.contains("స్నేహా")) {
                    return d;
                }
            }
            if (engName.contains("vikram")) {
                if (msgLower.contains("विक्रम") || msgLower.contains("বিক্রম") || msgLower.contains("விக்ரம்") || msgLower.contains("விக்ரம் ஷா") || msgLower.contains("விక్రమ్")) {
                    return d;
                }
            }
        }
        return null;
    }

    private String ensureSingleDrPrefix(String name) {
        if (name == null || name.trim().isEmpty()) {
            return "Unknown Doctor";
        }
        String cleaned = name.trim();
        while (cleaned.toLowerCase().startsWith("dr.") || cleaned.toLowerCase().startsWith("dr ")) {
            cleaned = cleaned.substring(3).trim();
        }
        return "Dr. " + cleaned;
    }

    private String extractDoctorNameFromMessage(String msg) {
        if (msg == null) return null;
        String msgLower = msg.toLowerCase();
        int idx = -1;
        int prefixLen = 0;
        
        if (msgLower.contains("dr. ")) {
            idx = msgLower.indexOf("dr. ");
            prefixLen = 4;
        } else if (msgLower.contains("dr ")) {
            idx = msgLower.indexOf("dr ");
            prefixLen = 3;
        } else if (msgLower.contains("doctor ")) {
            idx = msgLower.indexOf("doctor ");
            prefixLen = 7;
        }
        
        if (idx != -1) {
            String after = msg.substring(idx + prefixLen).trim();
            String[] words = after.split("\\s+");
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < Math.min(3, words.length); i++) {
                String w = words[i].replaceAll("[^a-zA-Z]", "");
                if (w.equalsIgnoreCase("tomorrow") || w.equalsIgnoreCase("today") || w.equalsIgnoreCase("at") || w.equalsIgnoreCase("on") || w.equalsIgnoreCase("for") || w.equalsIgnoreCase("in")) {
                    break;
                }
                if (!w.isEmpty()) {
                    if (sb.length() > 0) sb.append(" ");
                    sb.append(words[i]);
                }
            }
            return sb.toString().trim();
        }
        return null;
    }

    private String callGeminiApi(String system, String userMessage) {

        // FIXED — only 1 model, only 1 try (no retry loop)
        String model = "gemini-2.5-flash";

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("content-type", "application/json");

            Map<String, Object> body = new HashMap<>();

            // contents
            List<Map<String, Object>> contents = new ArrayList<>();
            Map<String, Object> contentMap = new HashMap<>();
            List<Map<String, String>> parts = new ArrayList<>();
            Map<String, String> partMap = new HashMap<>();
            partMap.put("text", userMessage);
            parts.add(partMap);
            contentMap.put("parts", parts);
            contents.add(contentMap);
            body.put("contents", contents);

            // systemInstruction
            Map<String, Object> systemInstruction = new HashMap<>();
            List<Map<String, String>> systemParts = new ArrayList<>();
            Map<String, String> systemPartMap = new HashMap<>();
            systemPartMap.put("text", system);
            systemParts.add(systemPartMap);
            systemInstruction.put("parts", systemParts);
            body.put("systemInstruction", systemInstruction);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + model + ":generateContent?key=" + geminiApiKey;

            org.springframework.core.ParameterizedTypeReference<Map<String, Object>> responseType =
                    new org.springframework.core.ParameterizedTypeReference<Map<String, Object>>() {};

            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    url, Objects.requireNonNull(HttpMethod.POST), request, responseType);

            Map<String, Object> respBody = response.getBody();
            if (respBody != null && respBody.containsKey("candidates")) {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> candidates =
                        (List<Map<String, Object>>) respBody.get("candidates");
                if (candidates != null && !candidates.isEmpty()) {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> content =
                            (Map<String, Object>) candidates.get(0).get("content");
                    if (content != null && content.containsKey("parts")) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> partsList =
                                (List<Map<String, Object>>) content.get("parts");
                        if (partsList != null && !partsList.isEmpty()) {
                            return (String) partsList.get(0).get("text");
                        }
                    }
                }
            }
            return "Sorry, I could not get a response. Please try again.";

        } catch (Exception e) {
            String errMsg = e.getMessage() != null ? e.getMessage() : "";

            // Rate limit hit
            if (errMsg.contains("429") || errMsg.contains("RESOURCE_EXHAUSTED")
                    || errMsg.contains("quota")) {
                return "⏳ Our AI assistant is temporarily resting!\n\n"
                        + "The free-tier Google Gemini API has hit its limit of 15 requests per minute. "
                        + "Please wait 30 to 45 seconds and try again!";
            }

            return "Error contacting AI service. Please try again.";
        }
    }
}