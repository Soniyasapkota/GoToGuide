// weatherService.js - Extended version
const axios = require('axios');

const getWeatherByCoordinates = async (lat, lng) => {
  try {
    const apiKey = process.env.OPENWEATHER_API_KEY;
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&units=metric&appid=${apiKey}`;
    
    const response = await axios.get(url);
    const data = response.data;
    
    return {
      temperature: Math.round(data.main.temp),
      feelsLike: Math.round(data.main.feels_like),
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      clouds: data.clouds.all,
      location: data.name
    };
  } catch (error) {
    console.error('Weather fetch error:', error);
    throw new Error('Unable to fetch weather data');
  }
};

const getWeatherByLocation = async (locationName) => {
  try {
    const apiKey = process.env.OPENWEATHER_API_KEY;
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${locationName},NP&units=metric&appid=${apiKey}`;
    
    const response = await axios.get(url);
    const data = response.data;
    
    return {
      temperature: Math.round(data.main.temp),
      feelsLike: Math.round(data.main.feels_like),
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      clouds: data.clouds.all,
      coordinates: {
        lat: data.coord.lat,
        lng: data.coord.lon
      }
    };
  } catch (error) {
    console.error('Weather fetch error:', error);
    return null;
  }
};

// NEW: 7-Day Forecast Function
const getWeatherForecast = async (lat, lng, days = 7) => {
  try {
    const apiKey = process.env.OPENWEATHER_API_KEY;
    
    // Using OpenWeather's One Call API 3.0 for forecast
    // Note: You may need to subscribe to this API (free tier available)
    const url = `https://api.openweathermap.org/data/3.0/onecall?lat=${lat}&lon=${lng}&exclude=minutely,hourly,alerts&units=metric&appid=${apiKey}`;
    
    const response = await axios.get(url);
    const data = response.data;
    
    // Format the forecast data
    const forecast = data.daily.slice(0, days).map(day => ({
      date: new Date(day.dt * 1000).toISOString(),
      temp: Math.round(day.temp.day),
      tempMin: Math.round(day.temp.min),
      tempMax: Math.round(day.temp.max),
      feelsLike: Math.round(day.feels_like.day),
      description: day.weather[0].description,
      icon: day.weather[0].icon,
      humidity: day.humidity,
      windSpeed: Math.round(day.wind_speed * 3.6), // Convert m/s to km/h
      clouds: day.clouds,
      pop: Math.round(day.pop * 100), // Probability of precipitation
      uvi: day.uvi
    }));
    
    return forecast;
  } catch (error) {
    console.error('Weather forecast error:', error.response?.data || error.message);
    
    // Fallback: Use 5-day forecast API (free tier) and extend it
    try {
      const fallbackUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lng}&units=metric&appid=${apiKey}`;
      const response = await axios.get(fallbackUrl);
      
      // Group by day and get one forecast per day
      const dailyForecasts = {};
      response.data.list.forEach(item => {
        const date = new Date(item.dt * 1000).toDateString();
        if (!dailyForecasts[date]) {
          dailyForecasts[date] = item;
        }
      });
      
      const forecast = Object.values(dailyForecasts).slice(0, days).map(day => ({
        date: new Date(day.dt * 1000).toISOString(),
        temp: Math.round(day.main.temp),
        tempMin: Math.round(day.main.temp_min),
        tempMax: Math.round(day.main.temp_max),
        feelsLike: Math.round(day.main.feels_like),
        description: day.weather[0].description,
        icon: day.weather[0].icon,
        humidity: day.main.humidity,
        windSpeed: Math.round(day.wind.speed * 3.6),
        clouds: day.clouds.all,
        pop: Math.round((day.pop || 0) * 100),
        uvi: 0
      }));
      
      return forecast;
    } catch (fallbackError) {
      console.error('Fallback forecast error:', fallbackError);
      throw new Error('Unable to fetch weather forecast');
    }
  }
};

module.exports = {
  getWeatherByCoordinates,
  getWeatherByLocation,
  getWeatherForecast
};