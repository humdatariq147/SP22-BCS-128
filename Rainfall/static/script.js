// Enhanced RaincastAI - Modern Rainfall Prediction Script
document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements - safely get elements that may not exist on all pages
    const modeInputs = document.getElementsByName('mode');
    const modeCards = document.querySelectorAll('.mode-card');
    const citySection = document.getElementById('city-section');
    const currentLocationSection = document.getElementById('current-location-section');
    const manualSection = document.getElementById('manual-section');
    const weatherSection = document.getElementById('weather-section');
    const resultContainer = document.getElementById('result');
    const loadingOverlay = document.getElementById('loading-overlay');
    const notificationContainer = document.getElementById('notification-container');
    
    // Global Variables
    let currentWeatherData = null;
    let predictionHistory = JSON.parse(localStorage.getItem('rainfallHistory')) || [];
    let currentCity = '';

    // Utility Functions
    const showLoading = (message = 'Processing...') => {
        const loadingText = document.getElementById('loading-text');
        if (loadingText) loadingText.textContent = message;
        if (loadingOverlay) loadingOverlay.classList.add('show');
    };

    const hideLoading = () => {
        if (loadingOverlay) loadingOverlay.classList.remove('show');
    };

    const showNotification = (message, type = 'info', duration = 5000) => {
        if (!notificationContainer) return; // Skip if container doesn't exist
        
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${getNotificationIcon(type)}"></i>
            <span>${message}</span>
        `;
        
        notificationContainer.appendChild(notification);
        
        // Trigger animation
        setTimeout(() => notification.classList.add('show'), 100);
        
        // Auto remove
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, duration);
    };

    const getNotificationIcon = (type) => {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-triangle',
            warning: 'exclamation-circle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    };

    const getWeatherIcon = (cloudCover, temperature) => {
        if (cloudCover > 80) return 'fas fa-cloud';
        if (cloudCover > 60) return 'fas fa-cloud-sun';
        if (cloudCover > 30) return 'fas fa-sun-cloud';
        return temperature > 25 ? 'fas fa-sun' : 'fas fa-snowflake';
    };

    const formatTemperature = (temp) => {
        return `${Math.round(temp)}°`;
    };

    const validateFormData = (data) => {
        const requiredFields = ['pressure', 'maxtemp', 'temparature', 'mintemp', 'dewpoint', 
                               'humidity', 'cloud', 'sunshine', 'winddirection', 'windspeed'];
        
        const missing = requiredFields.filter(field => !data[field] && data[field] !== 0);
        if (missing.length > 0) {
            throw new Error(`Missing required fields: ${missing.join(', ')}`);
        }

        // Validate ranges
        if (data.humidity < 0 || data.humidity > 100) {
            throw new Error('Humidity must be between 0 and 100%');
        }
        if (data.cloud < 0 || data.cloud > 100) {
            throw new Error('Cloud coverage must be between 0 and 100%');
        }
        if (data.winddirection < 0 || data.winddirection > 360) {
            throw new Error('Wind direction must be between 0 and 360 degrees');
        }
        if (data.sunshine < 0 || data.sunshine > 24) {
            throw new Error('Sunshine hours must be between 0 and 24');
        }

        return true;
    };

    // Animation Functions
    const createConfetti = (isRainfall) => {
        const colors = isRainfall 
            ? ['#ef4444', '#dc2626', '#b91c1c', '#991b1b'] 
            : ['#22c55e', '#16a34a', '#15803d', '#166534'];
        
        const particles = [];
        const particleCount = 50;
        
        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.style.cssText = `
                position: fixed;
                width: 10px;
                height: 10px;
                background: ${colors[Math.floor(Math.random() * colors.length)]};
                border-radius: 50%;
                pointer-events: none;
                z-index: 2001;
                top: -10px;
                left: ${Math.random() * window.innerWidth}px;
                animation: confettiFall ${2 + Math.random() * 3}s linear forwards;
            `;
            document.body.appendChild(particle);
            particles.push(particle);
        }

        // Add animation keyframes if not already added
        if (!document.getElementById('confetti-animation')) {
            const style = document.createElement('style');
            style.id = 'confetti-animation';
            style.textContent = `
                @keyframes confettiFall {
                    to {
                        transform: translateY(${window.innerHeight + 20}px) rotate(720deg);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        // Clean up particles
        setTimeout(() => {
            particles.forEach(particle => particle.remove());
        }, 5000);
    };

    // Mode Management
    const hideAllSections = () => {
        if (citySection) citySection.style.display = 'none';
        if (currentLocationSection) currentLocationSection.style.display = 'none';
        if (manualSection) manualSection.style.display = 'none';
        if (weatherSection) weatherSection.style.display = 'none';
        if (resultContainer) resultContainer.innerHTML = '';
        if (resultContainer) resultContainer.className = 'result-container';
    };

    const updateModeCards = () => {
        modeCards.forEach(card => {
            const radio = card.querySelector('input[type="radio"]');
            if (radio && radio.checked) {
                card.classList.add('active');
            } else if (radio) {
                card.classList.remove('active');
            }
        });
    };

    const handleModeChange = (selectedMode) => {
        hideAllSections();
        updateModeCards();
        
        switch (selectedMode) {
            case 'city':
                if (citySection) citySection.style.display = 'block';
                break;
            case 'current':
                if (currentLocationSection) currentLocationSection.style.display = 'block';
                break;
            case 'manual':
                if (manualSection) manualSection.style.display = 'block';
                break;
        }
    };

    // Weather Data Display
    const updateWeatherDisplay = (weatherData, city) => {
        // Update location
        const weatherLocation = document.getElementById('weather-location');
        if (weatherLocation) {
            weatherLocation.textContent = city;
        }

        // Update main temperature display
        const currentTempEl = document.getElementById('display-temp');
        const minTempEl = document.getElementById('display-min');
        const maxTempEl = document.getElementById('display-max');
        
        if (currentTempEl) currentTempEl.textContent = formatTemperature(weatherData.temparature);
        if (minTempEl) minTempEl.textContent = formatTemperature(weatherData.mintemp);
        if (maxTempEl) maxTempEl.textContent = formatTemperature(weatherData.maxtemp);

        // Update weather icon
        const weatherIcon = document.getElementById('weather-icon');
        if (weatherIcon) {
            weatherIcon.className = getWeatherIcon(weatherData.cloud, weatherData.temparature);
        }

        // Update metrics
        const metrics = {
            'display-humidity': `${weatherData.humidity}%`,
            'display-pressure': `${weatherData.pressure} hPa`,
            'display-wind': `${weatherData.windspeed} m/s`,
            'display-clouds': `${weatherData.cloud}%`
        };

        Object.entries(metrics).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        });

        // Update form fields
        const fields = {
            'pressure': weatherData.pressure,
            'maxtemp': weatherData.maxtemp.toFixed(1),
            'temparature': weatherData.temparature.toFixed(1),
            'mintemp': weatherData.mintemp.toFixed(1),
            'dewpoint': weatherData.dewpoint.toFixed(2),
            'humidity': weatherData.humidity,
            'cloud': weatherData.cloud,
            'sunshine': weatherData.sunshine.toFixed(2),
            'winddirection': weatherData.winddirection,
            'windspeed': weatherData.windspeed.toFixed(2)
        };

        Object.entries(fields).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.value = value;
        });
    };

    // Prediction Results
    const displayPredictionResult = (result, city) => {
        if (!resultContainer) return; // Skip if result container doesn't exist
        
        const isRainfall = result.prediction === "Rainfall";
        const icon = isRainfall ? 'umbrella' : 'sun';
        const bgClass = isRainfall ? 'result-rain' : 'result-no-rain';
        
        resultContainer.className = `result-container result-card ${bgClass}`;
        resultContainer.innerHTML = `
            <div class="result-icon">
                <i class="fas fa-${icon}"></i>
            </div>
            <h2>${result.prediction}</h2>
            ${result.probability ? `<p class="confidence">Confidence: ${result.probability}%</p>` : ''}
            <div class="result-details">
                <p><i class="fas fa-map-marker-alt"></i> ${city}</p>
                <p><i class="fas fa-clock"></i> ${new Date().toLocaleString()}</p>
                ${result.probability ? `<p><i class="fas fa-chart-line"></i> ${result.probability}% probability</p>` : ''}
                ${result.model_used ? `<p><i class="fas fa-brain"></i> ${result.model_used}</p>` : ''}
            </div>
        `;

        // Trigger confetti animation
        setTimeout(() => createConfetti(isRainfall), 500);
        
        // Save to history
        saveToHistory({
            prediction: result.prediction,
            probability: result.probability,
            city: city,
            timestamp: new Date().toISOString()
        });
        
        // Show success notification
        showNotification(
            `Prediction complete: ${result.prediction} ${result.probability ? `(${result.probability}% confidence)` : ''}`,
            'success'
        );
    };

    // History Management
    const saveToHistory = (data) => {
        const historyItem = {
            ...data,
            id: Date.now(),
            timestamp: new Date().toLocaleString()
        };
        
        predictionHistory.unshift(historyItem);
        if (predictionHistory.length > 20) predictionHistory.pop();
        
        localStorage.setItem('rainfallHistory', JSON.stringify(predictionHistory));
        updateHistoryDisplay();
    };

    const updateHistoryDisplay = () => {
        const historyContainer = document.getElementById('history-container');
        if (!historyContainer) return;

        if (predictionHistory.length === 0) {
            historyContainer.innerHTML = `
                <div class="no-history">
                    <i class="fas fa-history" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                    <p>No predictions yet. Make your first rainfall prediction to see it here!</p>
                </div>
            `;
            return;
        }

        historyContainer.innerHTML = predictionHistory.map(item => `
            <div class="history-item">
                <div class="history-icon">
                    <i class="fas fa-${item.prediction === 'Rainfall' ? 'cloud-rain' : 'sun'}"></i>
                </div>
                <div class="history-details">
                    <h4>${item.prediction}</h4>
                    <p>
                        <i class="fas fa-map-marker-alt"></i> ${item.city} | 
                        <i class="fas fa-clock"></i> ${item.timestamp}
                    </p>
                    ${item.probability ? `<span class="history-prob">${item.probability}% confidence</span>` : ''}
                </div>
            </div>
        `).join('');
    };

    window.clearHistory = () => {
        if (confirm('Are you sure you want to clear all prediction history? This action cannot be undone.')) {
            predictionHistory = [];
            localStorage.removeItem('rainfallHistory');
            updateHistoryDisplay();
            showNotification('Prediction history cleared successfully', 'success');
        }
    };

    // API Functions
    const fetchWeatherByCity = async (city) => {
        showLoading(`Fetching weather data for ${city}...`);
        
        try {
            const response = await fetch(`/get_weather?city=${encodeURIComponent(city)}`);
            const data = await response.json();
            
            if (!response.ok || data.error) {
                throw new Error(data.error || 'Failed to fetch weather data');
            }
            
            return data;
        } catch (error) {
            throw new Error(`Weather API Error: ${error.message}`);
        } finally {
            hideLoading();
        }
    };

    const fetchWeatherByCoords = async (lat, lon) => {
        showLoading('Fetching weather data for your location...');
        
        try {
            const response = await fetch(`/get_weather_coords?lat=${lat}&lon=${lon}`);
            const data = await response.json();
            
            if (!response.ok || data.error) {
                throw new Error(data.error || 'Failed to fetch weather data');
            }
            
            return data;
        } catch (error) {
            throw new Error(`Weather API Error: ${error.message}`);
        } finally {
            hideLoading();
        }
    };

    const makePrediction = async (weatherData, city) => {
        showLoading('Analyzing weather patterns...');
        
        try {
            validateFormData(weatherData);
            
            const response = await fetch('/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(weatherData)
            });
            
            const result = await response.json();
            
            if (!response.ok || result.error) {
                throw new Error(result.error || 'Prediction failed');
            }
            
            displayPredictionResult(result, city);
            
        } catch (error) {
            showNotification(error.message, 'error');
            resultContainer.innerHTML = `
                <div class="result-error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Prediction Error</h3>
                    <p>${error.message}</p>
                </div>
            `;
        } finally {
            hideLoading();
        }
    };

    // Geolocation Functions
    const getCurrentPosition = () => {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation is not supported by this browser'));
                return;
            }

            showLoading('Detecting your location...');
            
            navigator.geolocation.getCurrentPosition(
                position => {
                    hideLoading();
                    resolve(position);
                },
                error => {
                    hideLoading();
                    let message = 'Location access denied';
                    switch (error.code) {
                        case error.PERMISSION_DENIED:
                            message = 'Location access denied by user';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            message = 'Location information unavailable';
                            break;
                        case error.TIMEOUT:
                            message = 'Location request timed out';
                            break;
                    }
                    reject(new Error(message));
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000 // 5 minutes
                }
            );
        });
    };

    // Event Listeners
    
    // Mode selection
    modeInputs.forEach(input => {
        input.addEventListener('change', (e) => {
            handleModeChange(e.target.value);
        });
    });

    // Mode card clicks
    modeCards.forEach(card => {
        card.addEventListener('click', () => {
            const radio = card.querySelector('input[type="radio"]');
            if (radio) {
                radio.checked = true;
                handleModeChange(radio.value);
            }
        });
    });

    // City weather fetch
    const getWeatherCityBtn = document.getElementById('get-weather-city-btn');
    if (getWeatherCityBtn) {
        getWeatherCityBtn.addEventListener('click', async () => {
            const cityInput = document.getElementById('city');
            const city = cityInput.value.trim();
            
            if (!city) {
                showNotification('Please enter a city name', 'warning');
                cityInput.focus();
                return;
            }

            try {
                const weatherData = await fetchWeatherByCity(city);
                currentWeatherData = { ...weatherData, city };
                currentCity = city;
                
                updateWeatherDisplay(weatherData, city);
                weatherSection.style.display = 'block';
                
                showNotification(`Weather data for ${city} loaded successfully`, 'success');
                
                // Scroll to weather section
                weatherSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                
            } catch (error) {
                showNotification(error.message, 'error');
            }
        });
    }

    // Current location weather fetch
    const getWeatherCurrentBtn = document.getElementById('get-weather-current-btn');
    if (getWeatherCurrentBtn) {
        getWeatherCurrentBtn.addEventListener('click', async () => {
            try {
                const position = await getCurrentPosition();
                const { latitude, longitude } = position.coords;
                
                const weatherData = await fetchWeatherByCoords(latitude, longitude);
                currentWeatherData = { ...weatherData, city: 'Your Current Location' };
                currentCity = 'Your Current Location';
                
                updateWeatherDisplay(weatherData, 'Your Current Location');
                weatherSection.style.display = 'block';
                
                showNotification('Local weather data loaded successfully', 'success');
                
                // Scroll to weather section
                weatherSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                
            } catch (error) {
                showNotification(error.message, 'error');
            }
        });
    }

    // Manual prediction
    const predictManualBtn = document.getElementById('predict-manual-btn');
    if (predictManualBtn) {
        predictManualBtn.addEventListener('click', async () => {
            const formData = {};
            const inputs = document.querySelectorAll('#manual-form input[type="number"]');
            
            inputs.forEach(input => {
                const key = input.name.replace('_manual', '');
                formData[key] = parseFloat(input.value);
            });

            await makePrediction(formData, 'Manual Input');
        });
    }

    // Weather data prediction
    const predictBtn = document.getElementById('predict-btn');
    if (predictBtn) {
        predictBtn.addEventListener('click', async () => {
            if (!currentWeatherData) {
                showNotification('No weather data available. Please fetch weather data first.', 'warning');
                return;
            }

            const { city, ...weatherData } = currentWeatherData;
            await makePrediction(weatherData, city);
        });
    }

    // Smooth scrolling for navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (href && href.startsWith('#')) {
                e.preventDefault();
                const targetId = href.substring(1);
                const targetElement = document.getElementById(targetId);
                if (targetElement) {
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                }
            } else if (href && href.includes('#')) {
                // If it's a link to another page with a hash (e.g. /#prediction), let it behave normally 
                // unless we are already on that page.
                // For simplicity, let's just allow default behavior for non-pure-hash links.
                // The issue was preventDefault() on /developer and /model-evaluation
            }
        });
    });

    // Form enhancements
    document.querySelectorAll('input[type="number"]').forEach(input => {
        input.addEventListener('input', (e) => {
            // Remove invalid characters
            e.target.value = e.target.value.replace(/[^0-9.-]/g, '');
        });
        
        input.addEventListener('blur', (e) => {
            // Validate ranges on blur
            const min = parseFloat(e.target.min);
            const max = parseFloat(e.target.max);
            const value = parseFloat(e.target.value);
            
            if (!isNaN(min) && value < min) {
                e.target.value = min;
                showNotification(`Value adjusted to minimum: ${min}`, 'warning', 3000);
            }
            if (!isNaN(max) && value > max) {
                e.target.value = max;
                showNotification(`Value adjusted to maximum: ${max}`, 'warning', 3000);
            }
        });
    });

    // City input enhancements
    const cityInput = document.getElementById('city');
    if (cityInput) {
        cityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const btn = document.getElementById('get-weather-city-btn');
                if (btn) btn.click();
            }
        });

        // Auto-suggestions for cities (basic implementation)
        const popularCities = [
            'London', 'New York', 'Tokyo', 'Paris', 'Sydney', 'Mumbai', 'Berlin', 'Toronto',
            'Dubai', 'Singapore', 'Los Angeles', 'Chicago', 'Bangkok', 'Cairo', 'Moscow'
        ];

        cityInput.addEventListener('input', (e) => {
            const value = e.target.value.toLowerCase();
            let suggestions = document.getElementById('city-suggestions');
            
            if (!suggestions) {
                suggestions = document.createElement('div');
                suggestions.id = 'city-suggestions';
                suggestions.className = 'search-suggestions';
                cityInput.parentNode.appendChild(suggestions);
            }

            if (value.length > 1) {
                const matches = popularCities.filter(city => 
                    city.toLowerCase().includes(value)
                ).slice(0, 5);

                if (matches.length > 0) {
                    suggestions.innerHTML = matches.map(city => 
                        `<div class="suggestion-item" data-city="${city}">${city}</div>`
                    ).join('');
                    suggestions.style.display = 'block';
                } else {
                    suggestions.style.display = 'none';
                }
            } else {
                suggestions.style.display = 'none';
            }
        });
    }

    // Handle suggestion clicks
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('suggestion-item')) {
            const city = e.target.getAttribute('data-city');
            if (cityInput) cityInput.value = city;
            const suggestions = document.getElementById('city-suggestions');
            if (suggestions) suggestions.style.display = 'none';
        } else if (!e.target.closest('.search-input-group')) {
            const suggestions = document.getElementById('city-suggestions');
            if (suggestions) suggestions.style.display = 'none';
        }
    });

    // Initialize (only on home page)
    const modeRadio = document.querySelector('input[name="mode"]:checked');
    if (modeRadio) {
        const defaultMode = modeRadio.value;
        handleModeChange(defaultMode);
    }
    updateHistoryDisplay();

    // Add some basic chart visualization for the about section
    const initializeModelChart = () => {
        const canvas = document.getElementById('modelChart');
        if (!canvas || !window.Chart) return;

        // Set proper canvas dimensions
        canvas.width = 400;
        canvas.height = 300;
        canvas.style.width = '400px';
        canvas.style.height = '300px';

        const ctx = canvas.getContext('2d');
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Temperature', 'Humidity', 'Pressure', 'Wind', 'Cloud Cover', 'Other'],
                datasets: [{
                    data: [25, 20, 18, 15, 12, 10],
                    backgroundColor: [
                        '#06b6d4', '#10b981', '#4f46e5', '#f97316', '#ef4444', '#8b5cf6'
                    ],
                    borderWidth: 2,
                    borderColor: 'rgba(255, 255, 255, 0.1)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                aspectRatio: 1.33,
                plugins: {
                    legend: {
                        display: true,
                        position: 'bottom',
                        labels: {
                            color: 'rgba(255, 255, 255, 0.8)',
                            font: {
                                size: 12
                            },
                            padding: 15
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: 'white',
                        bodyColor: 'white',
                        borderColor: 'rgba(255, 255, 255, 0.2)',
                        borderWidth: 1,
                        callbacks: {
                            label: (context) => `${context.label}: ${context.parsed}% importance`
                        }
                    }
                },
                animation: {
                    animateRotate: true,
                    animateScale: true,
                    duration: 1500
                }
            }
        });
    };

    // Initialize chart when Chart.js is loaded
    if (window.Chart) {
        initializeModelChart();
    } else {
        // Chart.js not loaded, hide the chart container
        const chartContainer = document.querySelector('.model-visualization');
        if (chartContainer) {
            chartContainer.style.display = 'none';
        }
    }

    // Add keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + Enter to predict
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            const activeSection = document.querySelector('.input-section:not([style*="display: none"])');
            if (activeSection) {
                const predictBtn = activeSection.querySelector('.predict-btn, .primary-btn[id*="predict"]');
                if (predictBtn) predictBtn.click();
            }
        }
        
        // Escape to clear results
        if (e.key === 'Escape') {
            resultContainer.innerHTML = '';
            resultContainer.className = 'result-container';
        }
    });

    console.log('🌧️ RaincastAI initialized successfully!');
});