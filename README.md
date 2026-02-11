# CheckReality AI - Local Setup Instructions

Professional AI detection platform for text, images, and videos. Now with Firebase support.

## Prerequisites
- **Node.js**: v18 or higher
- **VS Code**: Recommended for development

## Installation
1. Download all files into a new folder.
2. Open VS Code in that folder.
3. Open the terminal (`Ctrl + ` `) and run:
   ```bash
   npm install
   ```

## Firebase Setup (Mandatory)
1. Go to [Firebase Console](https://console.firebase.google.com/).
2. Create a new project called `CheckReality AI`.
3. Enable **Authentication** (Email/Password).
4. Create a **Cloud Firestore** database (Production mode recommended).
5. Add a Web App to your project to get your configuration.

## Configuration
Create a `.env` file in the root directory and add your keys:
```env
VITE_API_KEY=your_gemini_api_key
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

## Running the App
Start the development server:
```bash
npm run dev
```
The application will be available at `http://localhost:3000`.

## Features
- **Real User Accounts**: Securely sign in and register auditors.
- **Persistent Scan History**: All AI detections are saved to Cloud Firestore and synced in real-time.
- **Multimodal AI Detection**: High-accuracy forensic analysis using Gemini 2.5 Flash.
- **Neural UI**: Futuristic dark-mode interface with forensic report generation.