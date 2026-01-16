// routes/weatherRoutes.js
const express = require('express');
const router = express.Router();
const { 
  getCurrentWeather, 
  getWeatherByLocationName,
  getForecast 
} = require('../controllers/weatherController');

// GET /api/weather?lat=xx&lng=xx - Current weather by coordinates
router.get('/', getCurrentWeather);

// GET /api/weather/forecast?lat=xx&lng=xx&days=7 - 7-day forecast
router.get('/forecast', getForecast);

// GET /api/weather/location/:locationName - Weather by location name
router.get('/location/:locationName', getWeatherByLocationName);

module.exports = router;