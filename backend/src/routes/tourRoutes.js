const express = require('express');
const router = express.Router();
const {
  createTour,
  getAllTours,
  getTourById,
  getMyTours,
  updateTour,
  deleteTour
} = require('../controllers/tourController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { getWeatherByLocation, getWeatherByCoordinates } = require('../utils/weatherUtils');

// =============================================================================
// IMPORTANT: Route order matters! Specific routes MUST come before dynamic ones
// =============================================================================

// Weather routes - MUST be first
router.get('/weather/:destination', async (req, res) => {
  try {
    const { destination } = req.params;
    const weather = await getWeatherByLocation(destination);
    
    if (!weather) {
      return res.status(404).json({
        status: 'error',
        message: 'Weather data not available for this location'
      });
    }
    
    res.json({
      status: 'success',
      data: { weather }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error fetching weather data',
      error: error.message
    });
  }
});

router.get('/weather-coords/:lat/:lng', async (req, res) => {
  try {
    const { lat, lng } = req.params;
    const weather = await getWeatherByCoordinates(parseFloat(lat), parseFloat(lng));
    
    res.json({
      status: 'success',
      data: { weather }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error fetching weather data',
      error: error.message
    });
  }
});

// Guide-specific routes - MUST come before /:tourId
router.get('/my-tours', authenticate, authorizeRoles('GUIDE'), getMyTours);

// Public routes
router.get('/', getAllTours); // Get all tours (public, but filtered)

// Protected routes - Create, Update, Delete
router.post('/', authenticate, authorizeRoles('GUIDE'), createTour);
router.put('/:tourId', authenticate, authorizeRoles('GUIDE', 'ADMIN'), updateTour);
router.delete('/:tourId', authenticate, authorizeRoles('GUIDE', 'ADMIN'), deleteTour);

// Get single tour - MUST be LAST (because :tourId is dynamic)
router.get('/:tourId', getTourById);

module.exports = router;