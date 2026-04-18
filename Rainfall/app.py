import webbrowser
from threading import Timer
from flask import Flask, request, jsonify, render_template, url_for
import pickle
import pandas as pd
import requests
import os
import math
from dotenv import load_dotenv
import logging
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)

# Load environment variables
load_dotenv()

# Load the enhanced trained model and feature names
try:
    # Try to load the enhanced model first
    with open("enhanced_rainfall_prediction_model.pkl", "rb") as file:
        model_data = pickle.load(file)
    logger.info("✅ Enhanced model loaded successfully!")
    logger.info(f"Model: {model_data.get('model_name', 'Unknown')}")
    
    # Get accuracy if available
    accuracy = model_data.get('performance_metrics', {}).get('accuracy', 'Unknown')
    if accuracy != 'Unknown':
        logger.info(f"Accuracy: {accuracy:.4f}")
        
except FileNotFoundError:
    try:
        # Fallback to original model
        with open("rainfall_prediction_model.pkl", "rb") as file:
            model_data = pickle.load(file)
        logger.warning("⚠️ Using original model (enhanced model not found)")
    except FileNotFoundError:
        logger.error("❌ No model file found! Please ensure model file exists.")
        raise

model = model_data["model"]
feature_names = model_data.get("feature_names", model_data.get("features", []))
scaler = model_data.get("scaler", None)
model_name = model_data.get("model_name", "Unknown Model")
model_accuracy = model_data.get('performance_metrics', {}).get('accuracy', None)

# Load API key from environment variable
WEATHER_API_KEY = os.getenv('WEATHER_API_KEY')
if not WEATHER_API_KEY:
    logger.warning("⚠️ Weather API key not found in environment variables. Weather fetching may not work.")

@app.route('/')
def index():
    """Render the main application page"""
    return render_template('index.html')

@app.route('/developer')
def developer():
    """Render the developer team page"""
    return render_template('developer.html')

@app.route('/model-evaluation')
def model_evaluation():
    """Render the model evaluation page"""
    return render_template('model_evaluation.html')

@app.route('/favicon.ico')
def favicon():
    """Serve favicon"""
    return app.send_static_file('favicon.ico')

@app.route('/health')
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "healthy",
        "model": model_name,
        "accuracy": model_accuracy,
        "timestamp": datetime.now().isoformat(),
        "features": len(feature_names)
    })

@app.route('/model-info')
def model_info():
    """Get model information"""
    return jsonify({
        "model_name": model_name,
        "accuracy": model_accuracy,
        "features": feature_names,
        "has_scaler": scaler is not None,
        "total_features": len(feature_names)
    })

@app.route('/get_weather', methods=['GET'])
def get_weather():
    """Get weather data for a specific city"""
    city = request.args.get('city')
    if not city:
        return jsonify({"error": "City parameter is required"}), 400

    if not WEATHER_API_KEY:
        return jsonify({"error": "Weather API key not configured"}), 500

    weather_url = f"http://api.openweathermap.org/data/2.5/weather?q={city}&appid={WEATHER_API_KEY}&units=metric"

    try:
        logger.info(f"Fetching weather data for: {city}")
        response = requests.get(weather_url, timeout=10)
        data = response.json()

        if response.status_code != 200 or data.get('cod') != 200:
            error_message = data.get('message', 'Error fetching weather data')
            logger.warning(f"Weather API error for {city}: {error_message}")
            return jsonify({"error": error_message}), 400

        # Extract required fields with better error handling
        try:
            main_data = data['main']
            clouds_data = data['clouds']
            wind_data = data['wind']
            
            pressure = main_data['pressure']
            temperature = main_data['temp']
            max_temp = main_data['temp_max']
            min_temp = main_data['temp_min']
            humidity = main_data['humidity']
            cloud = clouds_data['all']
            winddirection = wind_data.get('deg', 0)  # Default to 0 if not available
            windspeed = wind_data.get('speed', 0)    # Default to 0 if not available

            # Calculate dew point using Magnus formula (more accurate)
            a = 17.27
            b = 237.7
            alpha = ((a * temperature) / (b + temperature)) + math.log(humidity / 100.0)
            dewpoint = (b * alpha) / (a - alpha) if alpha != a else temperature
            
            # Estimate sunshine hours based on cloud coverage and time of day
            # Assume maximum daylight hours is 12 (can be improved with location-based calculation)
            max_daylight = 12
            sunshine = max_daylight * (1 - (cloud / 100))
            sunshine = max(0, min(sunshine, 24))  # Ensure within valid range

            weather_data = {
                "pressure": pressure,
                "maxtemp": max_temp,
                "temparature": temperature,  # Keep original spelling for compatibility
                "mintemp": min_temp,
                "dewpoint": round(dewpoint, 2),
                "humidity": humidity,
                "cloud": cloud,
                "sunshine": round(sunshine, 2),
                "winddirection": winddirection,
                "windspeed": windspeed,
                "city_name": data.get('name', city),
                "country": data.get('sys', {}).get('country', ''),
                "weather_description": data.get('weather', [{}])[0].get('description', ''),
                "timestamp": datetime.now().isoformat()
            }

            logger.info(f"Successfully fetched weather data for {city}")
            return jsonify(weather_data)
            
        except KeyError as e:
            logger.error(f"Missing weather data field: {e}")
            return jsonify({"error": f"Incomplete weather data: {str(e)}"}), 500
            
    except requests.exceptions.Timeout:
        logger.error(f"Timeout while fetching weather for {city}")
        return jsonify({"error": "Weather service timeout. Please try again."}), 504
    except requests.exceptions.RequestException as e:
        logger.error(f"Network error while fetching weather for {city}: {e}")
        return jsonify({"error": "Network error. Please check your connection."}), 503
    except Exception as e:
        logger.error(f"Unexpected error while fetching weather for {city}: {e}")
        return jsonify({"error": "An unexpected error occurred"}), 500

@app.route('/get_weather_coords', methods=['GET'])
def get_weather_coords():
    """Get weather data for specific coordinates"""
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    
    if not lat or not lon:
        return jsonify({"error": "Latitude and longitude parameters are required"}), 400

    if not WEATHER_API_KEY:
        return jsonify({"error": "Weather API key not configured"}), 500

    try:
        # Validate coordinates
        lat_float = float(lat)
        lon_float = float(lon)
        
        if not (-90 <= lat_float <= 90):
            return jsonify({"error": "Invalid latitude. Must be between -90 and 90."}), 400
        if not (-180 <= lon_float <= 180):
            return jsonify({"error": "Invalid longitude. Must be between -180 and 180."}), 400
            
    except ValueError:
        return jsonify({"error": "Invalid coordinate format. Must be numeric."}), 400

    weather_url = f"http://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={WEATHER_API_KEY}&units=metric"

    try:
        logger.info(f"Fetching weather data for coordinates: {lat}, {lon}")
        response = requests.get(weather_url, timeout=10)
        data = response.json()

        if response.status_code != 200 or data.get('cod') != 200:
            error_message = data.get('message', 'Error fetching weather data')
            logger.warning(f"Weather API error for coordinates {lat}, {lon}: {error_message}")
            return jsonify({"error": error_message}), 400

        # Extract required fields with better error handling
        try:
            main_data = data['main']
            clouds_data = data['clouds']
            wind_data = data['wind']
            
            pressure = main_data['pressure']
            temperature = main_data['temp']
            max_temp = main_data['temp_max']
            min_temp = main_data['temp_min']
            humidity = main_data['humidity']
            cloud = clouds_data['all']
            winddirection = wind_data.get('deg', 0)
            windspeed = wind_data.get('speed', 0)

            # Calculate dew point using Magnus formula
            a = 17.27
            b = 237.7
            alpha = ((a * temperature) / (b + temperature)) + math.log(humidity / 100.0)
            dewpoint = (b * alpha) / (a - alpha) if alpha != a else temperature

            # Estimate sunshine hours
            max_daylight = 12
            sunshine = max_daylight * (1 - (cloud / 100))
            sunshine = max(0, min(sunshine, 24))

            weather_data = {
                "pressure": pressure,
                "maxtemp": max_temp,
                "temparature": temperature,
                "mintemp": min_temp,
                "dewpoint": round(dewpoint, 2),
                "humidity": humidity,
                "cloud": cloud,
                "sunshine": round(sunshine, 2),
                "winddirection": winddirection,
                "windspeed": windspeed,
                "city_name": data.get('name', 'Current Location'),
                "country": data.get('sys', {}).get('country', ''),
                "weather_description": data.get('weather', [{}])[0].get('description', ''),
                "coordinates": {"lat": lat_float, "lon": lon_float},
                "timestamp": datetime.now().isoformat()
            }

            logger.info(f"Successfully fetched weather data for coordinates {lat}, {lon}")
            return jsonify(weather_data)
            
        except KeyError as e:
            logger.error(f"Missing weather data field: {e}")
            return jsonify({"error": f"Incomplete weather data: {str(e)}"}), 500
            
    except requests.exceptions.Timeout:
        logger.error(f"Timeout while fetching weather for coordinates {lat}, {lon}")
        return jsonify({"error": "Weather service timeout. Please try again."}), 504
    except requests.exceptions.RequestException as e:
        logger.error(f"Network error while fetching weather for coordinates {lat}, {lon}: {e}")
        return jsonify({"error": "Network error. Please check your connection."}), 503
    except Exception as e:
        logger.error(f"Unexpected error while fetching weather for coordinates {lat}, {lon}: {e}")
        return jsonify({"error": "An unexpected error occurred"}), 500

@app.route('/predict', methods=['POST'])
def predict():
    """Make rainfall prediction based on weather data"""
    try:
        data = request.json
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        # Log prediction request
        logger.info("Received prediction request")
        
        # Base features that should be provided
        base_features = ['pressure', 'maxtemp', 'temparature', 'mintemp', 'dewpoint', 
                        'humidity', 'cloud', 'sunshine', 'winddirection', 'windspeed']
        
        # Check if all base features are provided
        missing_features = [feature for feature in base_features if data.get(feature) is None]
        if missing_features:
            error_msg = f"Missing required weather parameters: {', '.join(missing_features)}"
            logger.warning(error_msg)
            return jsonify({"error": error_msg}), 400

        # Extract and validate input values
        try:
            input_data = {}
            for feature in base_features:
                value = data.get(feature)
                
                # Convert to float and validate
                if isinstance(value, str):
                    value = value.strip()
                    if value == '':
                        raise ValueError(f"Empty value for {feature}")
                
                float_value = float(value)
                
                # Basic range validation
                if feature == 'humidity' and not (0 <= float_value <= 100):
                    raise ValueError(f"Humidity must be between 0-100%, got {float_value}")
                if feature == 'cloud' and not (0 <= float_value <= 100):
                    raise ValueError(f"Cloud coverage must be between 0-100%, got {float_value}")
                if feature == 'winddirection' and not (0 <= float_value <= 360):
                    raise ValueError(f"Wind direction must be between 0-360°, got {float_value}")
                if feature == 'sunshine' and not (0 <= float_value <= 24):
                    raise ValueError(f"Sunshine hours must be between 0-24, got {float_value}")
                if feature == 'windspeed' and float_value < 0:
                    raise ValueError(f"Wind speed cannot be negative, got {float_value}")
                if feature == 'pressure' and not (800 <= float_value <= 1200):
                    logger.warning(f"Unusual pressure value: {float_value} hPa")
                
                input_data[feature] = float_value
                
        except (ValueError, TypeError) as ex:
            error_msg = f"Invalid input values: {str(ex)}"
            logger.warning(error_msg)
            return jsonify({"error": error_msg}), 400

        # Create input dataframe
        input_df = pd.DataFrame([input_data])
        
        # Apply feature engineering (same as in training)
        logger.info("Applying feature engineering...")
        
        if 'temp_range' in feature_names:
            input_df['temp_range'] = input_df['maxtemp'] - input_df['mintemp']
        
        if 'temp_dewpoint_diff' in feature_names:
            input_df['temp_dewpoint_diff'] = input_df['temparature'] - input_df['dewpoint']
        
        if 'humidity_cloud_product' in feature_names:
            input_df['humidity_cloud_product'] = input_df['humidity'] * input_df['cloud'] / 100
        
        # Pressure categories
        if any(col in feature_names for col in ['pressure_low', 'pressure_normal', 'pressure_high']):
            pressure = input_df['pressure'].iloc[0]
            input_df['pressure_low'] = 1 if pressure <= 1000 else 0
            input_df['pressure_normal'] = 1 if 1000 < pressure <= 1020 else 0
            input_df['pressure_high'] = 1 if pressure > 1020 else 0
        
        # Wind direction features
        if 'wind_dir_sin' in feature_names:
            import numpy as np
            wind_dir = input_df['winddirection'].iloc[0]
            input_df['wind_dir_sin'] = np.sin(wind_dir * np.pi / 180)
            input_df['wind_dir_cos'] = np.cos(wind_dir * np.pi / 180)
        
        # Interaction features
        if 'humidity_temp_interaction' in feature_names:
            input_df['humidity_temp_interaction'] = input_df['humidity'] * input_df['temparature']
        
        if 'pressure_humidity_ratio' in feature_names:
            input_df['pressure_humidity_ratio'] = input_df['pressure'] / (input_df['humidity'] + 1)
        
        # Select only the features used in training, in the correct order
        try:
            input_df = input_df.reindex(columns=feature_names, fill_value=0)
        except Exception as e:
            logger.error(f"Error reindexing features: {e}")
            return jsonify({"error": "Feature processing error"}), 500
        
        # Apply scaling if the model requires it
        if scaler is not None:
            logger.info("Applying feature scaling...")
            try:
                input_scaled = scaler.transform(input_df)
                prediction = model.predict(input_scaled)[0]
                probs = model.predict_proba(input_scaled)[0] if hasattr(model, 'predict_proba') else None
            except Exception as e:
                logger.error(f"Error in scaling or prediction: {e}")
                return jsonify({"error": "Model prediction error"}), 500
        else:
            try:
                prediction = model.predict(input_df)[0]
                probs = model.predict_proba(input_df)[0] if hasattr(model, 'predict_proba') else None
            except Exception as e:
                logger.error(f"Error in prediction: {e}")
                return jsonify({"error": "Model prediction error"}), 500

        # Process prediction result
        result = "Rainfall" if int(prediction) == 1 else "No Rainfall"
        logger.info(f"Prediction result: {result}")

        # Calculate probability
        probability = None
        if probs is not None:
            try:
                # Find probability for positive class (rainfall)
                if hasattr(model, 'classes_'):
                    classes = list(model.classes_)
                    if 1 in classes:
                        idx = classes.index(1)
                        probability = round(float(probs[idx]) * 100, 2)
                    else:
                        probability = round(float(probs[-1]) * 100, 2)
                else:
                    probability = round(float(probs[-1]) * 100, 2)
            except Exception as e:
                logger.warning(f"Error calculating probability: {e}")
                probability = None

        # Prepare response
        response = {
            "prediction": result,
            "model_used": model_name,
            "timestamp": datetime.now().isoformat(),
            "input_summary": {
                "temperature": f"{input_data['temparature']:.1f}°C",
                "humidity": f"{input_data['humidity']:.0f}%",
                "pressure": f"{input_data['pressure']:.0f} hPa",
                "cloud_cover": f"{input_data['cloud']:.0f}%"
            }
        }
        
        if probability is not None:
            response['probability'] = probability
            
        if model_accuracy is not None:
            response['model_accuracy'] = round(model_accuracy * 100, 2)

        logger.info(f"Prediction completed successfully: {result} ({probability}% confidence)" if probability else f"Prediction completed successfully: {result}")
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Unexpected error in prediction: {e}")
        return jsonify({"error": "An unexpected error occurred during prediction"}), 500

@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    return jsonify({"error": "Endpoint not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    logger.error(f"Internal server error: {error}")
    return jsonify({"error": "Internal server error"}), 500

# Function to open the browser automatically
def open_browser():
    """Open browser to application URL"""
    webbrowser.open_new("http://127.0.0.1:5000/")

if __name__ == "__main__":
    # Print startup information
    print("RaincastAI - Enhanced Rainfall Prediction System")
    print("=" * 50)
    print(f"Model: {model_name}")
    if model_accuracy:
        print(f"Accuracy: {model_accuracy:.2%}")
    print(f"Features: {len(feature_names)}")
    print(f"Scaler: {'Yes' if scaler else 'No'}")
    print(f"API Key: {'Configured' if WEATHER_API_KEY else 'Missing'}")
    print("=" * 50)
    print("Starting server...")
    
    # Automatically open the browser and run the app
    Timer(1, open_browser).start()
    app.run(debug=False, host='0.0.0.0', port=5000)