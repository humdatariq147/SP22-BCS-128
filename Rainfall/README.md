# RaincastAI - Enhanced Rainfall Prediction System

![RaincastAI](static/screenshot.png)

## 🌧️ Overview

RaincastAI is a sophisticated, AI-powered rainfall prediction system that combines advanced machine learning algorithms with real-time meteorological data to provide accurate rainfall forecasts. The application features a modern, responsive web interface with glassmorphism design elements and interactive visualizations.

## ✨ Features

### 🎯 Core Functionality
- **AI-Powered Predictions**: Uses Extra Trees ensemble learning algorithm with 88% accuracy
- **Real-time Weather Data**: Integration with OpenWeatherMap API for live weather information
- **Multiple Input Methods**: 
  - City-based weather lookup
  - GPS location detection
  - Manual weather parameter entry
- **Interactive Visualizations**: Real-time weather data display with animated elements

### 🎨 Modern UI/UX
- **Glassmorphism Design**: Modern, translucent interface with blur effects
- **Responsive Layout**: Optimized for all device sizes (desktop, tablet, mobile)
- **Animated Background**: Subtle rainfall and cloud animations
- **Dark Theme**: Professional dark interface with gradient accents
- **Interactive Elements**: Smooth transitions and hover effects

### 📊 Advanced Features
- **Prediction History**: Local storage of up to 20 recent predictions
- **Confidence Scoring**: Probability percentages for prediction reliability
- **Form Validation**: Real-time input validation with error messaging
- **Loading States**: Professional loading overlays and progress indicators
- **Notifications**: Toast-style notifications for user feedback

## 🚀 Quick Start

### Prerequisites
- Python 3.8 or higher
- OpenWeatherMap API key (free at [openweathermap.org](https://openweathermap.org/api))

### Installation

1. **Clone/Download the project**
   ```bash
   git clone <repository-url>
   cd rainfall-prediction
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the project root:
   ```env
   WEATHER_API_KEY=your_openweathermap_api_key_here
   ```

4. **Run the application**
   ```bash
   python app.py
   ```

5. **Access the application**
   
   The browser will automatically open to `http://localhost:5000`

## 🛠️ Technical Architecture

### Backend (Flask)
- **Framework**: Flask with RESTful API design
- **Machine Learning**: Scikit-learn Extra Trees Classifier
- **Data Processing**: Pandas for data manipulation
- **Weather API**: OpenWeatherMap integration
- **Error Handling**: Comprehensive error logging and user feedback

### Frontend
- **HTML5**: Semantic markup with accessibility features
- **CSS3**: Modern styling with CSS custom properties and animations
- **JavaScript (ES6+)**: Vanilla JS with modern features
- **Responsive Design**: Mobile-first approach with CSS Grid and Flexbox

### Machine Learning Model
- **Algorithm**: Extra Trees (Extremely Randomized Trees)
- **Accuracy**: 88% on test data
- **Features**: 20 engineered features including:
  - Temperature variables (current, min, max, dew point)
  - Atmospheric pressure
  - Humidity and cloud coverage
  - Wind speed and direction
  - Sunshine hours
  - Derived features (temperature range, pressure categories, etc.)

## 📁 Project Structure

```
rainfall-prediction/
├── app.py                                    # Flask application
├── templates/
│   └── index.html                           # Main HTML template
├── static/
│   ├── style.css                           # Modern CSS styling
│   ├── script.js                           # JavaScript functionality
│   ├── favicon.ico                         # Application icon
│   └── screenshot.png                      # Application screenshot
├── enhanced_rainfall_prediction_model.pkl   # Trained ML model
├── Enhanced_Rainfall_Prediction_ML.ipynb   # Jupyter notebook (training)
├── Rainfall.csv                            # Training dataset
├── requirements.txt                        # Python dependencies
├── .env                                    # Environment variables (create this)
└── README.md                              # This file
```

## 🎯 Usage Guide

### 1. City-Based Prediction
1. Select "City Search" mode
2. Enter any city name worldwide
3. Click "Get Weather" to fetch real-time data
4. Review the weather visualization
5. Click "Predict Rainfall" for AI analysis

### 2. GPS Location Prediction
1. Select "Current Location" mode
2. Allow location access when prompted
3. Weather data will be automatically fetched
4. Proceed with prediction

### 3. Manual Input
1. Select "Manual Input" mode
2. Enter all required weather parameters:
   - Temperature data (current, min, max)
   - Atmospheric pressure
   - Humidity percentage
   - Dew point
   - Wind speed and direction
   - Cloud coverage percentage
   - Sunshine hours
3. Click "Predict Rainfall"

## 🔧 Configuration

### Environment Variables
- `WEATHER_API_KEY`: Your OpenWeatherMap API key (required for weather fetching)

### API Endpoints
- `GET /` - Main application page
- `GET /health` - Health check endpoint
- `GET /model-info` - Model information
- `GET /get_weather?city=<city>` - Fetch weather by city
- `GET /get_weather_coords?lat=<lat>&lon=<lon>` - Fetch weather by coordinates
- `POST /predict` - Make rainfall prediction

## 📊 Model Information

### Training Data
- **Dataset**: Australian rainfall data
- **Features**: 10 base meteorological parameters + 10 engineered features
- **Preprocessing**: Feature scaling, categorical encoding, interaction terms

### Model Performance
- **Algorithm**: Extra Trees Classifier
- **Accuracy**: 88%
- **Cross-validation**: 5-fold validation performed
- **Feature Importance**: Humidity, temperature, and pressure are top predictors

### Feature Engineering
- Temperature range calculation
- Pressure categorization (low/normal/high)
- Wind direction trigonometric encoding
- Humidity-temperature interactions
- Cloud-sunshine relationships

## 🎨 Design Features

### Visual Elements
- **Color Palette**: Blue and purple gradients with cyan accents
- **Typography**: Inter and Poppins font families
- **Animations**: CSS animations for clouds, rain drops, and UI elements
- **Glassmorphism**: Backdrop blur effects with translucent surfaces

### Responsive Breakpoints
- **Desktop**: 1024px and above
- **Tablet**: 768px to 1023px
- **Mobile**: 480px to 767px
- **Small Mobile**: Below 480px

## 🔒 Security & Privacy

- **No Data Storage**: User location data is not stored on servers
- **HTTPS Ready**: Designed for secure deployment
- **Input Validation**: Comprehensive server-side validation
- **Error Handling**: Graceful error handling without exposing sensitive information

## 🚀 Deployment

### Development
```bash
python app.py
```

### Production
For production deployment, consider using:
- **Gunicorn**: WSGI HTTP Server
- **Nginx**: Reverse proxy and static file serving
- **Docker**: Containerization for easy deployment

Example Gunicorn command:
```bash
gunicorn --bind 0.0.0.0:5000 app:app
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenWeatherMap** for providing weather data API
- **Scikit-learn** for machine learning capabilities
- **Flask** for the web framework
- **Australian Bureau of Meteorology** for the training dataset

## 📞 Support

For support, email [your-email@example.com] or create an issue in the repository.

---

**RaincastAI** - Predicting rainfall with the power of artificial intelligence 🌧️🤖