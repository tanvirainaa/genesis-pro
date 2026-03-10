🧬 Genesis Pro — AI Dermatological Analysis System
A premium AI-powered web application that analyzes skin conditions using Claude Vision AI.

Features

7 skin condition detections (Acne, Dark Circles, Dry, Eye Bags, Normal, Oily, Pimple)
AI confidence scores and severity ratings
Full treatment protocols (daily, weekly, lifestyle)
Ingredient recommendations (use vs avoid)
Product type recommendations
Drag-and-drop image upload
Beautiful dark medical UI


Setup
1. Install dependencies
bashcd D:\PROJECTS\genesis-pro
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
2. Configure API Key
Edit .env and replace your_api_key_here with your key from https://console.anthropic.com
3. Run
bashpython app.py
Visit: http://127.0.0.1:5000

Project Structure
genesis-pro/
├── app.py                  # Flask backend + Claude AI integration
├── requirements.txt        # Python dependencies
├── .env                    # API keys (never share)
├── templates/
│   └── index.html          # Main UI (welcome + analysis screens)
└── static/
    ├── css/
    │   └── style.css       # Premium dark medical styling
    ├── js/
    │   └── app.js          # Frontend logic
    └── uploads/            # Temporary image storage (auto-cleaned)

Tech Stack

Backend: Python + Flask
AI: Anthropic Claude Vision API (claude-opus-4-5)
Frontend: Vanilla HTML/CSS/JS
Fonts: Cormorant Garamond + DM Sans + DM Mono