# How to Run the AI-Powered Hospital Management System

This document outlines the steps to build, run, and test the AI Hospital Management project.

## 1. Prerequisites
- **Java 17+**: Ensure Java 17 is installed.
- **Node.js**: Ensure Node.js 18+ is installed.
- **MySQL**: A running local instance of MySQL.

## 2. Database Setup
The application is pre-configured to use **H2**, an embedded, self-contained SQL file database. 
- **No external database server installation (like MySQL) is required!**
- The database files will be automatically created on startup at `backend/data/hospital_db` (or relative to where you launch the application).
- If you ever want to reset the database entirely, you can simply delete the `backend/data` directory while the backend is stopped.

## 3. Running the Backend (Spring Boot)
To run the Spring Boot backend server successfully:

### Option A: From the Terminal (Recommended)
1. Open your terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Run the startup command:
   - **On Windows (PowerShell - Default in VS Code/Terminal):**
     ```powershell
     .\mvnw spring-boot:run
     ```
   - **On Windows (Command Prompt / CMD):**
     ```cmd
     mvnw spring-boot:run
     ```
   - **On macOS/Linux:**
     ```bash
     ./mvnw spring-boot:run
     ```
3. The backend will start and listen on `http://localhost:8080`.

### Option B: From your IDE (IntelliJ IDEA / VS Code)
> [!IMPORTANT]
> **Working Directory Alignment:** When opening the project in your IDE, make sure to open/import the **`backend` folder directly** as the project root (or ensure your IDE's Run/Debug Configuration sets the Working Directory to the `backend` folder). 
> If the working directory is set to the workspace root instead of `backend`, your H2 database files will be created in a different location, leading to "split" database behavior.
> 
> *A `.vscode/launch.json` file has been added to automate this for VS Code users.*

## 4. Running the Frontend (React Vite)
1. Open a new terminal in the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install dependencies (if not already done):
   ```bash
   npm install
   ```
3. Start the Vite dev server:
   ```bash
   npm run dev
   ```
4. The frontend will start and be accessible at the printed URL (typically `http://localhost:5173`). 
   *(CORS has been robustly configured in the backend to allow local frontend requests on any dev port like 5173, 5174, etc.)*

## 5. Testing the Application
1. **Registration**: 
   - Go to `/register` and select **Admin**. Register an account using the Admin Secret Key (`ADMIN_SECRET_123`).
   - Register a **Doctor** and a **Patient**.
2. **Login**: Login with your newly created Patient account.
3. **Chatbot (Critical Feature)**:
   - Navigate to the Chat section in the Patient Dashboard.
   - You can test text or voice chat.
   - Note: The chatbot uses the Claude API. You MUST update `claude.api.key` in `backend/src/main/resources/application.properties` with a real API key for it to work. If you don't have one, the chat will return a simulated or error response.

## 6. Known Considerations
- The AI context injection automatically works by pulling appointments, records, and prescriptions for the logged-in patient before querying Claude.
- **Voice feature**: The voice recording requires a browser that supports `SpeechRecognition` (like Google Chrome).
