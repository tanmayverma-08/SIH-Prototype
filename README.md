# SIH-v1
SIH Prototype v1

# Integrated Platform for Crowdsourced Ocean Hazard Reporting & Social Media Analytics  

## Overview  
India’s coastline is highly vulnerable to hazards such as **tsunamis, storm surges, cyclones, high waves, rip currents, and abnormal sea behaviour**.  
While agencies like **INCOIS** provide early warnings using satellite data and sensors, **real-time citizen reports and social media insights are often delayed or missing**.  

This platform integrates:  
- **Crowdsourced hazard reporting** (citizens, volunteers, coastal residents).  
- **Social media analytics** (X/Twitter, YouTube, Reddit, Instagram).  
- **AI/NLP + Computer Vision (CV)** for hazard detection, sentiment, misinformation filtering, and impact assessment.  
- **Dynamic dashboards** for disaster managers.  
- **Weather & historical datasets** for predictive modeling.  

---

## ⚙️ System Architecture  

```
[ Citizens / Coastal Communities ] ---> [ Mobile/Web App ]  
                                         |  
                                         v  
                          [ Backend Gateway (Express.js + Node.js) ]  
                                         |  
      -----------------------------------------------------------------  
      |                 |                     |                      |  
[ MongoDB Database ]   [ AI/NLP Service ]   [ Scrapers ]      [ Weather APIs ]  
                       (Flask + Python)     (Python)         (IMD, INCOIS, NOAA)  

```

---

## Features  

### 1. **Crowdsourced Hazard Reporting**  
- Citizens submit **text, images, audio, and videos**.  
- **GPS auto-tagging** or manual location entry.  
- **Offline support** — syncs once connectivity is restored.  
- Aadhaar / blockchain-based **user authentication** for credibility.  

### 2. **Social Media Monitoring**  
- Scraping from **YouTube, Reddit, X (Twitter), Instagram**.  
- Collects **posts, comments, videos, photos, metadata**.  
- **NLP relevance detection** filters hazard content from noise.  

### 3. **AI/NLP Analytics**  
- **Entity extraction:** Location (GPS, gazetteer match), disaster type, scale.  
- **Impact signals:** casualties, flooding, infrastructure damage, urgency.  
- **Sentiment analysis:** fear, panic, misinformation detection.  
- **Urgency scoring** for prioritizing critical events.  

### 4. **Computer Vision (CV) Module**  
- **Image classification:** Detect flooding, fire, debris, or structural damage.  
- **Object detection:** Identify people trapped, vehicles, rescue boats.  
- **Video analysis:** Extract frames, detect hazard signals, quantify damage.  
- **Integration with citizen + social media uploads** for automated hazard tagging.  
- Models: OpenCV for preprocessing, PyTorch/TensorFlow for deep learning.  

### 5. **Dynamic Dashboard**  
- Interactive **map with hazard hotspots**.  
- Reports + social chatter + weather data overlaid in real-time.  
- Filters: hazard type, severity, location, time, source.  
- Alerts for **sudden spikes** in citizen reports or social mentions.  

### 6. **Weather & Historical Data Integration**  
- Live feeds from **INCOIS, IMD, NOAA**.  
- Hazard archives for **AI forecasting**.  
- Predictive models combining citizen, social, and official data.  

---

## Project Structure  

```
project-root/
│
├── frontend/                # React-based web interface
│   ├── public/              # Static assets
│   └── src/                 # React components
│
├── backend/                 # Node.js + Express.js API gateway
│   ├── routes/              # REST API endpoints
│   ├── controllers/         # Business logic
│   └── models/              # MongoDB schemas
│
├── services/
│   ├── ai_nlp/              # Flask service for AI/NLP
│   │   ├── models/          # Pretrained models (NER, classification)
│   │   └── utils/           # NLP pipelines, preprocessing
│   └── scrapers/            # Python scripts for web scraping
│
├── database/
│   └── schemas/             # MongoDB schema definitions
│
├── docs/                    # Documentation
├── requirements.txt         # Python dependencies (AI/ML, scrapers)
├── package.json             # Node.js dependencies
└── README.md                # Project documentation
```

## 🛠️ Tech Stack  

- **Frontend:** React, HTML5, CSS3, Leaflet.js / MapLibre  
- **Backend:** Node.js, Express.js  
- **Database:** MongoDB  
- **AI/NLP (Python):** Flask, Transformers, SpaCy, scikit-learn, PyTorch  
- **Computer Vision (Python):** OpenCV, PyTorch/TensorFlow, torchvision  
- **Scraping (Python):** BeautifulSoup, Requests, Selenium, Tweepy, PRAW  
- **Mapping:** Leaflet.js, MapLibre, OpenStreetMap  
- **Auth:** Aadhaar API / Blockchain identity  
- **Weather Data:** INCOIS, IMD, NOAA APIs  

