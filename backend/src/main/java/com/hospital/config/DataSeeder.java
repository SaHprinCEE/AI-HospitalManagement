package com.hospital.config;

import com.hospital.model.Doctor;
import com.hospital.model.User;
import com.hospital.repository.DoctorRepository;
import com.hospital.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Random;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner initDatabase(UserRepository userRepository, DoctorRepository doctorRepository, org.springframework.security.crypto.password.PasswordEncoder passwordEncoder) {
        return args -> {
            if (userRepository.findAll().stream().noneMatch(u -> "DOCTOR".equals(u.getRole()))) {
                String[] firstNames = {
                    "Amit", "Priya", "Ramesh", "Sneha", "Vikram", "Anjali", "Rohan", "Meera", "Arjun", "Sunita",
                    "Rahul", "Kavita", "Deepak", "Pooja", "Sanjay", "Ritu", "Manish", "Neha", "Suresh", "Kiran",
                    "Rajesh", "Nidhi", "Anil", "Swati", "Vivek", "Aarti", "Prakash", "Shilpa", "Manoj", "Jyoti",
                    "Vijay", "Rekha", "Ashok", "Asha", "Tarun", "Preeti", "Naveen", "Mamta", "Vikas", "Vandana",
                    "Sunil", "Poonam", "Ravi", "Anita", "Pradeep", "Divya", "Santosh", "Nisha", "Alok", "Rina",
                    "Dinesh", "Seema", "Nitin", "Rupa", "Ajay", "Maya", "Gopal", "Leela", "Yogesh", "Meena",
                    "Hemant", "Geeta", "Kamal", "Vinod", "Shobha", "Pravin", "Sushma", "Akhil", "Shruti", "Siddharth"
                };

                String[] lastNames = {
                    "Sharma", "Verma", "Gupta", "Singh", "Kumar", "Patel", "Desai", "Joshi", "Reddy", "Rao",
                    "Iyer", "Menon", "Nair", "Pillai", "Das", "Bose", "Sen", "Chatterjee", "Mukherjee", "Banerjee",
                    "Dutta", "Roy", "Choudhury", "Agarwal", "Goyal", "Bansal", "Singhal", "Jain", "Shah", "Mehta",
                    "Trivedi", "Bhat", "Hegde", "Kulkarni", "Deshmukh", "Patil", "Jadhav", "Shinde", "Pawar", "Kamble",
                    "More", "Yadav", "Chauhan", "Rajput", "Thakur", "Mishra", "Tiwari", "Pandey", "Dubey", "Tripathi"
                };

                String[] specializations = {
                    "General Medicine", "Cardiology", "Pediatrics", "Dermatology", "Neurology",
                    "Orthopedics", "General Surgery", "Urology", "Oncology", "Endocrinology",
                    "Psychiatry", "Ophthalmology", "ENT (Otolaryngology)", "Nephrology"
                };

                Random rand = new Random(42); // fixed seed for reproducibility

                int doctorCount = 0;
                for (String spec : specializations) {
                    for (int i = 0; i < 5; i++) {
                        String firstName = firstNames[doctorCount];
                        String lastName = lastNames[(doctorCount * 7) % lastNames.length]; // Mix it up
                        
                        User docUser = new User();
                        docUser.setName("Dr. " + firstName + " " + lastName);
                        docUser.setEmail(firstName.toLowerCase() + "." + lastName.toLowerCase() + "@cityhospital.in");
                        docUser.setPassword(passwordEncoder.encode("password123"));
                        
                        // Realistic Indian Phone Number
                        long phoneEnd = 10000000L + rand.nextInt(89999999);
                        docUser.setPhone("+91 98" + phoneEnd);
                        docUser.setRole("DOCTOR");
                        userRepository.save(docUser);

                        Doctor doctor = new Doctor();
                        doctor.setUserId(docUser.getId());
                        doctor.setSpecialization(spec);
                        
                        // Realistic Experience: 5 to 35 years
                        int experience = 5 + rand.nextInt(30);
                        doctor.setExperienceYears(experience);
                        
                        // Realistic Fee: generally higher for higher experience, rounded to nearest 100
                        double baseFee = 500 + (experience * 50);
                        baseFee = Math.round(baseFee / 100.0) * 100.0;
                        if(baseFee > 2500) baseFee = 2500;
                        doctor.setConsultationFee(baseFee);
                        
                        doctorRepository.save(doctor);
                        doctorCount++;
                    }
                }
                System.out.println("70 Realistic Indian Doctors have been successfully inserted into the database.");
            }
        };
    }
}
