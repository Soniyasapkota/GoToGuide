const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { generateTripPlan } = require('../services/geminiService');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Generate AI Trip Plan
router.post('/generate', authenticate, async (req, res) => {
  try {
    const {
      destination,
      startDate,
      endDate,
      days,
      budget,
      travelStyle,
      interests,
      groupType
    } = req.body;

    // Validate inputs
    if (!destination || !days || !budget || !travelStyle) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required fields'
      });
    }

    // Generate trip plan using Gemini
    const tripPlan = await generateTripPlan({
      destination,
      startDate,
      endDate,
      days,
      budget,
      travelStyle,
      interests,
      groupType
    });

    // Save to database (optional - for history)
    const savedPlan = await prisma.tripPlan.create({
      data: {
        userId: req.user.id,
        destination,
        days: parseInt(days),
        budget,
        travelStyle,
        interests,
        groupType,
        planData: tripPlan,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null
      }
    });

    res.json({
      status: 'success',
      data: {
        tripPlan,
        planId: savedPlan.id
      }
    });

  } catch (error) {
    console.error('Generate trip plan error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to generate trip plan'
    });
  }
});

// Get user's saved trip plans
router.get('/my-plans', authenticate, async (req, res) => {
  try {
    const plans = await prisma.tripPlan.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { plans }
    });

  } catch (error) {
    console.error('Get plans error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch trip plans'
    });
  }
});

// Get specific trip plan
router.get('/:planId', authenticate, async (req, res) => {
  try {
    const plan = await prisma.tripPlan.findUnique({
      where: { id: req.params.planId }
    });

    if (!plan || plan.userId !== req.user.id) {
      return res.status(404).json({
        status: 'error',
        message: 'Trip plan not found'
      });
    }

    res.json({
      status: 'success',
      data: { plan }
    });

  } catch (error) {
    console.error('Get plan error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch trip plan'
    });
  }
});

// Delete trip plan
router.delete('/:planId', authenticate, async (req, res) => {
  try {
    const plan = await prisma.tripPlan.findUnique({
      where: { id: req.params.planId }
    });

    if (!plan || plan.userId !== req.user.id) {
      return res.status(404).json({
        status: 'error',
        message: 'Trip plan not found'
      });
    }

    await prisma.tripPlan.delete({
      where: { id: req.params.planId }
    });

    res.json({
      status: 'success',
      message: 'Trip plan deleted'
    });

  } catch (error) {
    console.error('Delete plan error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete trip plan'
    });
  }
});

module.exports = router;