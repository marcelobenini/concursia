# **App Name**: Concursia

## Core Features:

- User Authentication: Secure user login/registration with email/password and optional Google authentication via Firebase Auth.
- Onboarding Process: Collect user profile data (name, target exam, availability, learning style, accessibility needs, and proficiency levels) and store it in Firestore.
- AI-Powered Study Plan Generation: Generate personalized study plans by providing the syllabus to Gemini 2.5. The tool reasons over the user's profile, and the exam syllabus PDF uploaded to Firebase Storage to create an optimized plan.
- Syllabus Upload and Processing: Allow users to upload exam syllabus PDFs to Firebase Storage.
- Data Storage: Store user data, study plans, and flashcards using Firestore.

## Style Guidelines:

- Primary color: Soft olive green (#A8B999) to evoke a calm and focused atmosphere.
- Background color: Beige (#F5F5DC), a desaturated shade of soft olive green, to promote readability and reduce eye strain.
- Accent color: Teal (#008080) to highlight key elements and calls to action, providing visual contrast.
- Font pairing: 'Inter' (sans-serif) for body text to ensure clarity and 'Poppins' (sans-serif) for headlines for a contemporary and geometric style.
- Mobile-first responsive design for accessibility on various devices.
- Minimalist UI/UX design inspired by international study platforms to provide a clear and intuitive interface.