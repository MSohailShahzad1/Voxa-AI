# 🎙️ Voxa AI

<div align="center">

![Voxa AI](https://img.shields.io/badge/Voxa-AI-blue?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=for-the-badge&logo=tailwind-css)
![Groq](https://img.shields.io/badge/Groq-API-orange?style=for-the-badge)

**Your AI-Powered Voice Interview Coach**

[Live Demo](https://voxa-ai-pied.vercel.app/) · [Report Bug](https://github.com/MSohailShahzad1/Voxa-AI/issues) · [Request Feature](https://github.com/MSohailShahzad1/Voxa-AI/issues)

</div>

---

## 📖 About The Project

Voxa AI is a real-time voice interview coach that helps users improve their communication skills through AI-powered feedback. Practice technical and behavioral interviews with a conversational AI that analyzes your fluency, grammar, and emotional presence.

### ✨ Key Features

- 🎤 **Real-time Voice Interaction** - Speak naturally and get instant responses
- 🤖 **AI Interviewer** - Powered by Groq's Llama 3.3 70B (Free API)
- 📹 **Facial Emotion Detection** - Real-time confidence and nervousness tracking
- 📊 **Live Analytics** - Fluency scoring, filler word detection, and emotion charts
- 🎨 **Modern 3D UI** - Glassmorphic design with animated backgrounds
- 🔊 **Text-to-Speech** - Natural voice responses using Web Speech API
- 📱 **Fully Responsive** - Works on desktop, tablet, and mobile
- 💰 **100% Free to Run** - Uses free APIs and services

---

## 🚀 Tech Stack

| Category               | Technology                  |
| ---------------------- | --------------------------- |
| **Framework**          | Next.js 16 (App Router)     |
| **Language**           | TypeScript                  |
| **Styling**            | Tailwind CSS v4             |
| **AI Model**           | Groq API (Llama 3.3 70B)    |
| **Speech Recognition** | Web Speech API              |
| **Speech Synthesis**   | Web Speech API              |
| **Emotion Detection**  | Face-API.js (TensorFlow.js) |
| **Charts**             | Chart.js                    |
| **Icons**              | Lucide React                |
| **Deployment**         | Vercel                      |

---

## 📸 Screenshots

<div align="center">

### Main Interface

_Clean 3D glassmorphic design with real-time emotion tracking_

### Conversation View

_Live transcription with AI responses and fluency feedback_

### Analytics Dashboard

_Confidence and nervousness tracking throughout the session_

</div>

---

## 🛠️ Installation

### Prerequisites

- Node.js 18+
- npm or yarn
- Chrome or Edge browser (for best Web Speech API support)

### Step 1: Clone the Repository

```bash
git clone https://github.com/MSohailShahzad1/Voxa-AI.git
cd voxa-ai
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Set Up Environment Variables

Create a `.env.local` file in the root directory:

```env
GROQ_API_KEY=gsk_your_groq_api_key_here
```

Get your free Groq API key from [Groq Console](https://console.groq.com).

### Step 4: Download Face-API Models

Run this PowerShell script to download the required models:

```powershell
New-Item -ItemType Directory -Force -Path "public/models"

Invoke-WebRequest -Uri "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-weights_manifest.json" -OutFile "public/models/tiny_face_detector_model-weights_manifest.json"
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-shard1" -OutFile "public/models/tiny_face_detector_model-shard1"
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_expression_model-weights_manifest.json" -OutFile "public/models/face_expression_model-weights_manifest.json"
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_expression_model-shard1" -OutFile "public/models/face_expression_model-shard1"
```

### Step 5: Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in Chrome or Edge.

---

## 🎯 Usage

1. **Click "Start Practice"** - Allow camera and microphone permissions
2. **Listen to Voxa's greeting** - The AI will introduce itself
3. **Answer the question** - Speak clearly and naturally
4. **Pause when done** - Voxa will process your response
5. **Receive feedback** - Get real-time fluency tips and follow-up questions
6. **Track your progress** - Watch your confidence score improve

### Controls

| Button  | Function                       |
| ------- | ------------------------------ |
| 🎤/🎤❌ | Mute/Unmute microphone         |
| 🔊/🔊❌ | Toggle silent mode (text-only) |
| 📷      | Toggle camera on/off           |
| ▶️/⏹️   | Start/End interview session    |

---

## 📁 Project Structure

```
voxa-ai/
├── app/
│   ├── api/
│   │   └── interviewer/
│   │       └── route.ts          # Groq API integration
│   ├── components/
│   │   ├── ClientOnly.tsx        # SSR wrapper
│   │   ├── EmotionChart.tsx      # Confidence/nervousness chart
│   │   ├── ErrorSuppressor.tsx   # Error boundary
│   │   └── VideoFeed.tsx         # Webcam component
│   ├── hooks/
│   │   ├── useEmotionDetection.ts # Face-API integration
│   │   ├── useVoiceInput.ts      # Speech recognition
│   │   └── useVoiceOutput.ts     # Speech synthesis
│   ├── lib/
│   │   └── suppress-errors.ts    # Error suppression utilities
│   ├── types/
│   │   └── face-api.d.ts         # TypeScript definitions
│   ├── globals.css               # Global styles
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Main application
├── public/
│   └── models/                   # Face-API models
├── .env.local                    # Environment variables
├── package.json
├── tailwind.config.ts
└── README.md
```

---

## 🚀 Deployment

### Deploy to Vercel (Recommended)

1. Push your code to GitHub
2. Visit [Vercel](https://voxa-ai-pied.vercel.app/)
3. Import your repository
4. Add environment variable: `GROQ_API_KEY`
5. Click "Deploy"

```bash
# Or deploy via CLI
npm install -g vercel
vercel
```

---

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 🐛 Known Issues

| Issue                              | Solution                                           |
| ---------------------------------- | -------------------------------------------------- |
| Voice input not working in Firefox | Use Chrome or Edge for full Web Speech API support |
| Camera not detected                | Check browser permissions and refresh              |
| Emotion detection slow on mobile   | Desktop recommended for best performance           |

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [Face-API.js](https://github.com/justadudewhohacks/face-api.js) - Emotion detection
- [Groq](https://groq.com) - Free AI API
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) - Voice recognition
- [Lucide](https://lucide.dev) - Beautiful icons
- [Tailwind CSS](https://tailwindcss.com) - Styling

---

## 📧 Contact

Muhammad Sohail Shahzad - [@yourtwitter](https://twitter.com/MSohailShazad)

Project Link: [https://github.com/yourusername/Voxa-AI](https://github.com/MSohailShahzad1/Voxa-AI)

---

<div align="center">

Made with ❤️ for better interviews

</div>
```
