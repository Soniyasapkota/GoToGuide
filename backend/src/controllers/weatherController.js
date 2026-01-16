// weatherController.js
const { 
  getWeatherByCoordinates, 
  getWeatherByLocation,
  getWeatherForecast 
} = require('../utils/weatherUtils');

// @desc    Get current weather by coordinates
// @route   GET /api/weather?lat=xx&lng=xx
// @access  Public
const getCurrentWeather = async (req, res) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        status: 'error',
        message: 'Latitude and longitude are required'
      });
    }

    const weather = await getWeatherByCoordinates(lat, lng);

    res.json({
      status: 'success',
      data: weather
    });
  } catch (error) {
    console.error('Weather error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch weather data',
      error: error.message
    });
  }
};

// @desc    Get weather by location name
// @route   GET /api/weather/location/:locationName
// @access  Public
const getWeatherByLocationName = async (req, res) => {
  try {
    const { locationName } = req.params;

    if (!locationName) {
      return res.status(400).json({
        status: 'error',
        message: 'Location name is required'
      });
    }

    const weather = await getWeatherByLocation(locationName);

    if (!weather) {
      return res.status(404).json({
        status: 'error',
        message: 'Weather data not found for this location'
      });
    }

    res.json({
      status: 'success',
      data: weather
    });
  } catch (error) {
    console.error('Weather error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch weather data',
      error: error.message
    });
  }
};

// @desc    Get 7-day weather forecast
// @route   GET /api/weather/forecast?lat=xx&lng=xx&days=7
// @access  Public
const getForecast = async (req, res) => {
  try {
    const { lat, lng, days = 7 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        status: 'error',
        message: 'Latitude and longitude are required'
      });
    }

    const forecast = await getWeatherForecast(lat, lng, parseInt(days));

    res.json({
      status: 'success',
      forecast,
      location: {
        lat: parseFloat(lat),
        lng: parseFloat(lng)
      }
    });
  } catch (error) {
    console.error('Weather forecast error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch weather forecast',
      error: error.message
    });
  }
};

module.exports = {
  getCurrentWeather,
  getWeatherByLocationName,
  getForecast
};