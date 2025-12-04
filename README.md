# SmartClean AI - Intelligent Waste Detection System

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.8+-blue.svg)
![React](https://img.shields.io/badge/react-18.2-blue.svg)
![FastAPI](https://img.shields.io/badge/fastapi-0.104-green.svg)
![YOLOv8](https://img.shields.io/badge/yolov8-latest-red.svg)

**SmartClean AI** is a premium real-time waste detection SaaS platform powered by YOLOv8 artificial intelligence. Monitor cleanliness across multiple zones with intelligent cameras and advanced analytics.

![SmartClean AI Dashboard](https://via.placeholder.com/1200x600?text=SmartClean+AI+Dashboard)

## ✨ Features

- 🎥 **Real-Time Detection** - Instant waste detection on multiple camera streams
- 📊 **Advanced Analytics** - Comprehensive dashboards with charts and statistics
- 🗺️ **Multi-Zone Management** - Organize cameras by geographic zones with GPS mapping
- 📸 **Smart Cameras** - Support for RTSP, HTTP, USB webcams, and public streams
- 📜 **Complete History** - Track all detections with advanced filtering
- 🌐 **Live Webcam Detection** - Real-time detection using your browser webcam
- 🎨 **Premium UI** - Modern, responsive interface with dark mode
- 🌍 **Moroccan Cities** - Pre-configured with 15 Moroccan cities and streets
- 📈 **Cleanliness Scoring** - Automatic zone cleanliness scoring
- 📥 **CSV Export** - Export detection history for analysis

## 🚀 Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - SQL toolkit and ORM
- **YOLOv8** - State-of-the-art object detection
- **Ultralytics** - YOLOv8 implementation
- **OpenCV** - Computer vision library
- **Pillow** - Image processing

### Frontend
- **React 18** - UI framework
- **Vite 5** - Build tool
- **TailwindCSS** - Utility-first CSS
- **Leaflet** - Interactive maps
- **Recharts** - Charting library
- **Lucide React** - Icon library

## 📋 Prerequisites

- Python 3.8+
- Node.js 18+
- Git

## 🛠️ Installation

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/smartclean-ai.git
cd smartclean-ai
```

### 2. Backend Setup

```bash
# Install Python dependencies
pip install -r requirements.txt

# Download YOLOv8 model (if not included)
# The model will auto-download on first run

# Run the backend server
cd backend
python main.py
```

The backend will start on `http://127.0.0.1:8000`

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will start on `http://localhost:5173`

## 📁 Project Structure

```
smartclean-ai/
├── backend/
│   ├── main.py                 # FastAPI application
│   ├── api/                    # API endpoints
│   ├── models/                 # Database models
│   ├── services/               # Business logic
│   └── ws/                     # WebSocket handlers
├── frontend/
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── pages/              # Page components
│   │   ├── services/           # API services
│   │   └── utils/              # Utility functions
│   └── public/
├── weights/                    # YOLOv8 model weights
├── static/                     # Static files (uploads, results)
├── data.yaml                   # YOLOv8 dataset configuration
└── requirements.txt            # Python dependencies
```

## 🎯 Usage

### Creating a Zone

1. Navigate to **Zones** page
2. Click **New Zone**
3. Select a Moroccan city or use GPS coordinates
4. Click on the map to set location
5. Click **Create**

### Adding a Camera

1. Navigate to **Cameras** page
2. Click **Add Camera**
3. Select camera type (RTSP, USB, HTTP, Public)
4. Enter stream URL or select a test camera
5. Configure detection settings
6. Assign to a zone
7. Click **Create Camera**

### Viewing Analytics

1. Navigate to **Dashboard**
2. View real-time statistics:
   - Active surveillance zones
   - Installed cameras
   - Total detections
   - Cleanliness score
3. Analyze temporal activity and geographic distribution

### Live Webcam Detection

1. Navigate to **Webcam Live**
2. Click **Import Video** to test with a video file
3. View real-time detections with bounding boxes
4. Monitor FPS and confidence statistics

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```env
DATABASE_URL=sqlite:///./detection.db
YOLO_MODEL=yolov8n.pt
CONFIDENCE_THRESHOLD=0.25
```

### YOLOv8 Configuration

Edit `data.yaml` to configure detection classes:

```yaml
names:
  0: bottle
  1: can
  2: plastic
  3: paper
```

## 📊 API Endpoints

### Zones
- `GET /api/zones` - Get all zones
- `POST /api/zones` - Create zone
- `PUT /api/zones/{id}` - Update zone
- `DELETE /api/zones/{id}` - Delete zone

### Cameras
- `GET /api/cameras` - Get all cameras
- `POST /api/cameras` - Create camera
- `PUT /api/cameras/{id}` - Update camera
- `DELETE /api/cameras/{id}` - Delete camera
- `POST /api/cameras/{id}/start` - Start camera stream
- `POST /api/cameras/{id}/stop` - Stop camera stream

### Detections
- `GET /api/detections` - Get all detections
- `POST /api/detections/detect-frame` - Detect on frame
- `POST /api/detections/detect-frame-annotated` - Detect with annotations

### Analytics
- `GET /api/analytics/dashboard` - Get dashboard data
- `GET /api/analytics/timeline` - Get temporal data
- `GET /api/analytics/geographic` - Get geographic data

## 🎨 Screenshots

### Dashboard
![Dashboard](https://via.placeholder.com/800x400?text=Dashboard)

### Zone Management
![Zones](https://via.placeholder.com/800x400?text=Zone+Management)

### Camera Configuration
![Cameras](https://via.placeholder.com/800x400?text=Camera+Configuration)

### Live Detection
![Live Detection](https://via.placeholder.com/800x400?text=Live+Detection)

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👤 Author

**Your Name**
- GitHub: [@yourusername](https://github.com/yourusername)
- LinkedIn: [Your LinkedIn](https://linkedin.com/in/yourprofile)
- Email: your.email@example.com

## 🙏 Acknowledgments

- [Ultralytics YOLOv8](https://github.com/ultralytics/ultralytics) - Object detection model
- [FastAPI](https://fastapi.tiangolo.com/) - Web framework
- [React](https://react.dev/) - UI library
- [TailwindCSS](https://tailwindcss.com/) - CSS framework
- [Leaflet](https://leafletjs.com/) - Interactive maps

## 📞 Support

For support, email your.email@example.com or open an issue on GitHub.

---

⭐ If you find this project useful, please give it a star on GitHub!
