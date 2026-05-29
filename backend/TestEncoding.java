public class TestEncoding {
    public static void main(String[] args) {
        String msgLower = "আমি একটি অ্যাপয়েন্টমেন্ট বুক করতে চাই".toLowerCase().trim();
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
        System.out.println("mentionsSymptom: " + mentionsSymptom);
    }
}
