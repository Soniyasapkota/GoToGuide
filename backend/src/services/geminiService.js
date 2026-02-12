const axios = require('axios');

const generateTripPlan = async (tripData) => {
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
    } = tripData;

    const prompt = `
You are an expert travel planner for Nepal. Create a detailed ${days}-day itinerary for ${destination}.

Trip Details:
- Destination: ${destination}
- Duration: ${days} days
- Budget: ${budget}
- Travel Style: ${travelStyle}
- Interests: ${interests.join(', ')}
- Group Type: ${groupType}
- Travel Dates: ${startDate} to ${endDate}

CRITICAL: You MUST respond with ONLY valid JSON. No markdown, no backticks, no explanations, no comments. Just pure JSON.

Provide a trip plan in this EXACT JSON format:

{
  "tripTitle": "Catchy title for the trip",
  "overview": "Brief overview of the trip (2-3 sentences)",
  "bestTimeToVisit": "When is the best time and why",
  "budgetBreakdown": {
    "accommodation": "Estimated cost",
    "food": "Estimated cost",
    "activities": "Estimated cost",
    "transportation": "Estimated cost",
    "total": "Total estimated cost"
  },
  "days": [
    {
      "day": 1,
      "title": "Day title",
      "theme": "Day theme",
      "activities": [
        {
          "time": "09:00 AM",
          "title": "Activity name",
          "description": "Detailed description",
          "duration": "2 hours",
          "cost": "$20",
          "tips": "Useful tips",
          "location": "Specific location"
        }
      ],
      "meals": {
        "breakfast": "Restaurant with cost",
        "lunch": "Restaurant with cost",
        "dinner": "Restaurant with cost"
      },
      "accommodation": {
        "name": "Hotel name",
        "type": "Hotel type",
        "priceRange": "Price range",
        "location": "Area",
        "amenities": ["WiFi", "Breakfast"],
        "bookingTip": "Booking advice"
      }
    }
  ],
  "packingList": ["item1", "item2", "item3"],
  "safetyTips": ["tip1", "tip2", "tip3"],
  "localCustoms": ["custom1", "custom2"],
  "emergencyContacts": [
    {
      "name": "Police",
      "number": "100"
    }
  ]
}

IMPORTANT: 
- Provide REAL places and restaurants in ${destination}
- Include specific prices in USD
- Create ${days} complete days
- NO MARKDOWN, NO BACKTICKS, NO COMMENTS - ONLY JSON
- Make sure all strings are properly escaped
- Use double quotes for all JSON properties
`;

    console.log('🔄 Generating trip plan with Gemini 2.5 Flash...');

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 8192,
          responseMimeType: "application/json" // Force JSON response
        }
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 120000
      }
    );

    let text = response.data.candidates[0].content.parts[0].text;
    console.log('📝 Raw response length:', text.length);

    // Aggressive cleaning
    text = text.trim();
    
    // Remove markdown code blocks
    text = text.replace(/```json\s*/g, '');
    text = text.replace(/```\s*/g, '');
    
    // Remove any text before first {
    const firstBrace = text.indexOf('{');
    if (firstBrace > 0) {
      text = text.substring(firstBrace);
    }
    
    // Remove any text after last }
    const lastBrace = text.lastIndexOf('}');
    if (lastBrace !== -1 && lastBrace < text.length - 1) {
      text = text.substring(0, lastBrace + 1);
    }

    // Remove comments (// or /* */)
    text = text.replace(/\/\/.*$/gm, '');
    text = text.replace(/\/\*[\s\S]*?\*\//g, '');
    
    // Remove trailing commas before closing braces/brackets
    text = text.replace(/,(\s*[}\]])/g, '$1');

    console.log('🧹 Cleaned response length:', text.length);

    try {
      const tripPlan = JSON.parse(text);
      console.log('✅ Trip plan parsed successfully!');
      return tripPlan;
    } catch (parseError) {
      console.error('❌ JSON Parse Error:', parseError.message);
      console.error('📄 Failed text (first 500 chars):', text.substring(0, 500));
      console.error('📄 Failed text (last 500 chars):', text.substring(text.length - 500));
      
      // Try to fix common JSON issues
      try {
        // Replace single quotes with double quotes
        text = text.replace(/'/g, '"');
        // Fix unescaped quotes in strings
        text = text.replace(/([^\\])"([^",:}\]]*)"([^,:}\]]*)"([^,:}\]]*?)"/g, '$1"$2\\"$3\\"$4"');
        
        const tripPlan = JSON.parse(text);
        console.log('✅ Trip plan parsed after fixes!');
        return tripPlan;
      } catch (secondError) {
        throw new Error('Failed to parse AI response as JSON');
      }
    }

  } catch (error) {
    console.error('❌ Error details:', error.response?.data || error.message);
    
    if (error.response?.status === 429) {
      throw new Error('Rate limit exceeded. Please try again in a few minutes.');
    } else if (error.response?.status === 403) {
      throw new Error('API key invalid. Please check your Gemini API key.');
    } else if (error.message.includes('JSON')) {
      throw new Error('AI generated invalid response. Please try again.');
    } else {
      throw new Error('Failed to generate trip plan. Please try again.');
    }
  }
};

module.exports = {
  generateTripPlan
};