const axios = require('axios');

// ─── Currency config ────────────────────────────────────────────────────────
const CURRENCY_RATES = {
  USD: { symbol: '$',   rate: 1,      name: 'US Dollar' },
  NPR: { symbol: 'रू',  rate: 133.5,  name: 'Nepali Rupee' },
  EUR: { symbol: '€',   rate: 0.92,   name: 'Euro' },
  GBP: { symbol: '£',   rate: 0.79,   name: 'British Pound' },
  INR: { symbol: '₹',   rate: 83.1,   name: 'Indian Rupee' },
  AUD: { symbol: 'A$',  rate: 1.53,   name: 'Australian Dollar' },
  CAD: { symbol: 'C$',  rate: 1.36,   name: 'Canadian Dollar' },
  CNY: { symbol: '¥',   rate: 7.24,   name: 'Chinese Yuan' },
};

// ─── Month names helper ─────────────────────────────────────────────────────
const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// ─── WMO weather code descriptions ─────────────────────────────────────────
const WMO = {
  0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',
  45:'Foggy',48:'Icy fog',51:'Light drizzle',53:'Moderate drizzle',55:'Dense drizzle',
  61:'Slight rain',63:'Moderate rain',65:'Heavy rain',
  71:'Slight snow',73:'Moderate snow',75:'Heavy snow',
  80:'Slight showers',81:'Moderate showers',82:'Violent showers',
  95:'Thunderstorm',96:'Thunderstorm with hail',99:'Severe thunderstorm'
};

// ─── 1. Geocode any Nepal district via Open-Meteo free geocoding API ────────
const geocodeDestination = async (destination) => {
  try {
    const res = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
      params: { name: `${destination} Nepal`, count: 1, language: 'en', format: 'json' },
      timeout: 8000
    });
    const r = res.data?.results?.[0];
    if (!r) throw new Error('No result');
    console.log(`Geocoded ${destination} -> ${r.latitude}, ${r.longitude}`);
    return { lat: r.latitude, lng: r.longitude, resolvedName: r.name };
  } catch (err) {
    console.warn(`Geocoding fallback for ${destination}:`, err.message);
    return { lat: 27.7172, lng: 85.3240, resolvedName: destination }; // Kathmandu fallback
  }
};

// ─── 2. Fetch live weather + 12-month climate normals from Open-Meteo ───────
const fetchWeatherData = async (lat, lng, destination) => {
  try {
    const now = new Date();
    const oneYearAgo = new Date(now);
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const toISO = (d) => d.toISOString().split('T')[0];

    const [currentRes, climateRes] = await Promise.all([
      axios.get('https://api.open-meteo.com/v1/forecast', {
        params: {
          latitude: lat, longitude: lng,
          current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,cloud_cover',
          timezone: 'Asia/Kathmandu', forecast_days: 1
        },
        timeout: 10000
      }),
      axios.get('https://archive-api.open-meteo.com/v1/archive', {
        params: {
          latitude: lat, longitude: lng,
          start_date: toISO(oneYearAgo),
          end_date: toISO(now),
          daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration',
          timezone: 'Asia/Kathmandu'
        },
        timeout: 15000
      })
    ]);

    // Current weather
    const cur = currentRes.data.current;
    const currentWeather = {
      temperature: Math.round(cur.temperature_2m),
      feelsLike: Math.round(cur.apparent_temperature),
      humidity: cur.relative_humidity_2m,
      precipitation: cur.precipitation,
      windSpeed: Math.round(cur.wind_speed_10m),
      cloudCover: cur.cloud_cover,
      condition: WMO[cur.weather_code] || 'Unknown',
      weatherCode: cur.weather_code,
      fetchedAt: new Date().toISOString()
    };

    // Monthly averages from historical data
    const daily = climateRes.data.daily;
    const buckets = {};
    for (let m = 1; m <= 12; m++) buckets[m] = { max: [], min: [], precip: [], sun: [] };

    daily.time.forEach((dateStr, i) => {
      const m = parseInt(dateStr.split('-')[1]);
      if (daily.temperature_2m_max[i] != null) buckets[m].max.push(daily.temperature_2m_max[i]);
      if (daily.temperature_2m_min[i] != null) buckets[m].min.push(daily.temperature_2m_min[i]);
      if (daily.precipitation_sum[i] != null) buckets[m].precip.push(daily.precipitation_sum[i]);
      if (daily.sunshine_duration[i] != null) buckets[m].sun.push(daily.sunshine_duration[i] / 3600);
    });

    const avg = (arr) => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : null;
    const sum = (arr) => arr.length ? +(arr.reduce((a, b) => a + b, 0)).toFixed(1) : null;

    const monthlyClimate = Object.entries(buckets).map(([month, d]) => ({
      month: parseInt(month),
      monthName: MONTH_NAMES[parseInt(month) - 1],
      avgMaxTemp: avg(d.max),
      avgMinTemp: avg(d.min),
      totalPrecip: sum(d.precip),
      avgSunshineHours: avg(d.sun)
    }));

    console.log(`Weather fetched: ${currentWeather.temperature}C, ${currentWeather.condition}`);
    return { currentWeather, monthlyClimate, currentMonth: now.getMonth() + 1 };

  } catch (err) {
    console.error('Weather fetch error:', err.message);
    return null;
  }
};

// ─── 3. Ask Gemini to analyze real weather data → dynamic season ratings ─────
const analyzeSeasonWithGemini = async (destination, weatherData) => {
  if (!weatherData) return null;
  const { currentWeather, monthlyClimate, currentMonth } = weatherData;

  const table = monthlyClimate.map(m =>
    `${m.monthName}: max ${m.avgMaxTemp}C / min ${m.avgMinTemp}C / rain ${m.totalPrecip}mm / sun ${m.avgSunshineHours}h`
  ).join('\n');

  const currentMonthName = MONTH_NAMES[currentMonth - 1];
  const prompt = [
    `You are a Nepal travel weather analyst. Analyze this REAL measured weather data for ${destination} and return season travel ratings.`,
    ``,
    `RIGHT NOW in ${destination}:`,
    `Temperature: ${currentWeather.temperature}C (feels like ${currentWeather.feelsLike}C)`,
    `Condition: ${currentWeather.condition}`,
    `Humidity: ${currentWeather.humidity}%`,
    `Wind: ${currentWeather.windSpeed} km/h`,
    `Cloud cover: ${currentWeather.cloudCover}%`,
    ``,
    `ACTUAL MONTHLY CLIMATE (past 12 months measured data):`,
    table,
    ``,
    `Current month: ${currentMonthName}`,
    ``,
    `Rules: Respond ONLY with valid JSON — no markdown, no backticks, no extra text.`,
    `Base all ratings and descriptions strictly on the numeric data above.`,
    `Rating scale: 1=avoid, 2=poor, 3=okay, 4=good, 5=excellent.`,
    ``,
    `Required JSON structure:`,
    `{`,
    `  "best": "best months string based on data",`,
    `  "currentMonthAssessment": "one sentence about visiting in ${currentMonthName} referencing real numbers",`,
    `  "currentConditionSummary": "friendly one-liner about right-now conditions",`,
    `  "seasons": {`,
    `    "spring": { "months": "Mar-May", "rating": 4, "desc": "evidence-based description with actual temp/rain numbers" },`,
    `    "summer": { "months": "Jun-Aug", "rating": 2, "desc": "evidence-based description with actual temp/rain numbers" },`,
    `    "autumn": { "months": "Sep-Nov", "rating": 5, "desc": "evidence-based description with actual temp/rain numbers" },`,
    `    "winter": { "months": "Dec-Feb", "rating": 3, "desc": "evidence-based description with actual temp/rain numbers" }`,
    `  },`,
    `  "rainiestMonth": "month name from data",`,
    `  "driestMonth": "month name from data",`,
    `  "hottestMonth": "month name from data",`,
    `  "coldestMonth": "month name from data"`,
    `}`,
  ].join('\n');

  const res = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 800, responseMimeType: 'application/json' }
    },
    { headers: { 'Content-Type': 'application/json' }, timeout: 30000 }
  );

  let text = res.data.candidates[0].content.parts[0].text.trim()
    .replace(/```json\s*/g, '').replace(/```\s*/g, '');
  const first = text.indexOf('{'), last = text.lastIndexOf('}');
  if (first >= 0 && last >= 0) text = text.slice(first, last + 1);
  text = text.replace(/,(\s*[}\]])/g, '$1');
  return JSON.parse(text);
};

// ─── 4. Main: geocode + real weather + Gemini trip plan ─────────────────────
const generateTripPlan = async (tripData) => {
  try {
    const {
      destination, startDate, endDate, days,
      budget, travelStyle, interests, groupType,
      currency = 'USD'
    } = tripData;

    const currencyInfo = CURRENCY_RATES[currency] || CURRENCY_RATES.USD;

    // Parallel: geocode + nothing else yet (weather needs coords)
    const coords = await geocodeDestination(destination);

    // Parallel: real weather + will feed into both season analysis AND the trip plan prompt
    const weatherData = await fetchWeatherData(coords.lat, coords.lng, destination);

    // Season analysis (Gemini reads real weather data)
    let dynamicSeasonData = null;
    try {
      dynamicSeasonData = await analyzeSeasonWithGemini(destination, weatherData);
    } catch (e) {
      console.warn('Season analysis skipped:', e.message);
    }

    // Build weather context block to inject into main trip prompt
    let weatherContext = '';
    if (weatherData) {
      const { currentWeather, monthlyClimate } = weatherData;
      weatherContext = `
LIVE WEATHER DATA FOR ${destination.toUpperCase()} (fetched from Open-Meteo right now):
Current: ${currentWeather.temperature}C (feels ${currentWeather.feelsLike}C), ${currentWeather.condition}, ${currentWeather.humidity}% humidity, ${currentWeather.windSpeed}km/h wind

Monthly climate averages (real measured data):
${monthlyClimate.map(m => `${m.monthName}: ${m.avgMaxTemp}C max / ${m.totalPrecip}mm rain / ${m.avgSunshineHours}h sun`).join(' | ')}

Use this data to:
- Make bestTimeToVisit evidence-based not generic
- Add weather-specific tips to activities  
- Tailor packing list to current conditions
`;
    }

    // NOTE: The JSON schema uses NO template literals inside string values to avoid
    // confusing Gemini into reproducing them verbatim in its output.
    const currSym = currencyInfo.symbol;
    const currName = currencyInfo.name;

    const prompt = [
      `You are an expert Nepal travel planner. Create a detailed ${days}-day itinerary for ${destination}, Nepal.`,
      ``,
      `TRIP DETAILS:`,
      `- Destination: ${destination}, Nepal`,
      `- Duration: ${days} days`,
      `- Budget: ${budget}`,
      `- Travel Style: ${travelStyle}`,
      `- Interests: ${interests.join(', ')}`,
      `- Group Type: ${groupType}`,
      `- Dates: ${startDate || 'flexible'} to ${endDate || 'flexible'}`,
      `- Currency to use for ALL prices: ${currName} (symbol: ${currSym})`,
      ``,
      weatherContext,
      `RULES:`,
      `1. Respond with ONLY valid JSON — no markdown, no backticks, no comments, no extra text.`,
      `2. Every price/cost field MUST use the currency symbol "${currSym}" followed by a number. Example: "${currSym}1500"`,
      `3. Create exactly ${days} day objects in the "days" array.`,
      `4. Use REAL existing restaurants, hotels, and places in ${destination}, Nepal.`,
      `5. googleMapsQuery must be a real searchable string (e.g. "Boudhanath Stupa Kathmandu").`,
      ``,
      `Respond with JSON matching this exact structure (replace ALL placeholder text with real content):`,
      `{`,
      `  "tripTitle": "string",`,
      `  "overview": "string - 2-3 sentences, mention current weather if relevant",`,
      `  "bestTimeToVisit": "string - evidence-based using real weather data above",`,
      `  "weatherAdvisory": "string - specific advice based on live conditions",`,
      `  "budgetBreakdown": {`,
      `    "accommodation": "string with ${currSym} amount",`,
      `    "food": "string with ${currSym} amount",`,
      `    "activities": "string with ${currSym} amount",`,
      `    "transportation": "string with ${currSym} amount",`,
      `    "total": "string with ${currSym} amount"`,
      `  },`,
      `  "days": [`,
      `    {`,
      `      "day": 1,`,
      `      "title": "string",`,
      `      "theme": "string",`,
      `      "weatherNote": "string",`,
      `      "activities": [`,
      `        {`,
      `          "time": "09:00 AM",`,
      `          "title": "string",`,
      `          "description": "string",`,
      `          "duration": "string",`,
      `          "cost": "${currSym}XX",`,
      `          "tips": "string",`,
      `          "location": "real place name in ${destination}",`,
      `          "googleMapsQuery": "real searchable Google Maps query"`,
      `        }`,
      `      ],`,
      `      "meals": {`,
      `        "breakfast": { "restaurant": "real name", "description": "food description with ${currSym} price", "location": "restaurant name, ${destination}, Nepal", "googleMapsQuery": "restaurant name ${destination} Nepal" },`,
      `        "lunch":     { "restaurant": "real name", "description": "food description with ${currSym} price", "location": "restaurant name, ${destination}, Nepal", "googleMapsQuery": "restaurant name ${destination} Nepal" },`,
      `        "dinner":    { "restaurant": "real name", "description": "food description with ${currSym} price", "location": "restaurant name, ${destination}, Nepal", "googleMapsQuery": "restaurant name ${destination} Nepal" }`,
      `      },`,
      `      "accommodation": {`,
      `        "name": "real hotel name",`,
      `        "type": "string",`,
      `        "priceRange": "${currSym}XX - ${currSym}XX per night",`,
      `        "location": "area, ${destination}",`,
      `        "googleMapsQuery": "hotel name ${destination} Nepal",`,
      `        "amenities": ["WiFi", "Breakfast"],`,
      `        "bookingTip": "string"`,
      `      }`,
      `    }`,
      `  ],`,
      `  "packingList": ["item1", "item2", "item3"],`,
      `  "safetyTips": ["tip1", "tip2"],`,
      `  "localCustoms": ["custom1", "custom2"],`,
      `  "nepaliPhrases": [`,
      `    {"phrase": "Namaste", "meaning": "Hello / Greetings", "pronunciation": "Na-mas-tay"},`,
      `    {"phrase": "Dhanyabad", "meaning": "Thank you", "pronunciation": "Dhan-ya-bad"},`,
      `    {"phrase": "Kati ho?", "meaning": "How much does it cost?", "pronunciation": "Ka-ti ho"},`,
      `    {"phrase": "Ramro chha", "meaning": "It is beautiful", "pronunciation": "Ram-ro chha"},`,
      `    {"phrase": "Maaf garnuhos", "meaning": "Excuse me / Sorry", "pronunciation": "Maaf gar-nu-hos"}`,
      `  ],`,
      `  "emergencyContacts": [`,
      `    {"name": "Police", "number": "100"},`,
      `    {"name": "Tourist Police", "number": "1144"},`,
      `    {"name": "Ambulance", "number": "102"},`,
      `    {"name": "Nepal Tourism Board", "number": "+977-1-4256909"}`,
      `  ]`,
      `}`,
    ].join('\n');

    console.log('Generating trip plan with Gemini...');
    const res = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 8192, responseMimeType: 'application/json' }
      },
      { headers: { 'Content-Type': 'application/json' }, timeout: 120000 }
    );

    let text = res.data.candidates[0].content.parts[0].text.trim()
      .replace(/```json\s*/g, '').replace(/```\s*/g, '');
    const fb = text.indexOf('{'); if (fb > 0) text = text.substring(fb);
    const lb = text.lastIndexOf('}'); if (lb !== -1 && lb < text.length - 1) text = text.substring(0, lb + 1);
    text = text.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/,(\s*[}\]])/g, '$1');

    let tripPlan;
    try {
      tripPlan = JSON.parse(text);
    } catch {
      tripPlan = JSON.parse(text.replace(/'/g, '"'));
    }

    // Attach real data
    tripPlan.currency = currencyInfo;
    tripPlan.liveWeather = weatherData?.currentWeather || null;
    tripPlan.monthlyClimate = weatherData?.monthlyClimate || null;
    tripPlan.seasonData = dynamicSeasonData; // AI-analyzed from real Open-Meteo data

    // Build Google Maps URLs
    if (tripPlan.days) {
      tripPlan.days = tripPlan.days.map(day => ({
        ...day,
        activities: (day.activities || []).map(a => ({
          ...a,
          googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.googleMapsQuery || a.location)}`
        })),
        meals: Object.fromEntries(['breakfast','lunch','dinner'].map(t => {
          const m = day.meals?.[t];
          return [t, m ? { ...m, googleMapsUrl: m.googleMapsQuery ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.googleMapsQuery)}` : null } : null];
        })),
        accommodation: day.accommodation ? {
          ...day.accommodation,
          googleMapsUrl: day.accommodation.googleMapsQuery
            ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(day.accommodation.googleMapsQuery)}`
            : null
        } : null
      }));
    }

    console.log('Trip plan generated successfully!');
    return tripPlan;

  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
    if (error.response?.status === 429) throw new Error('Rate limit exceeded. Please try again.');
    if (error.response?.status === 403) throw new Error('Invalid Gemini API key.');
    if (error.message?.includes('JSON')) throw new Error('AI returned invalid response. Please try again.');
    throw new Error('Failed to generate trip plan. Please try again.');
  }
};

// ─── Standalone endpoint: just weather + season for a destination ────────────
const getDestinationWeather = async (destination) => {
  const coords = await geocodeDestination(destination);
  const weatherData = await fetchWeatherData(coords.lat, coords.lng, destination);
  let seasonData = null;
  try { seasonData = await analyzeSeasonWithGemini(destination, weatherData); } catch (e) {}
  return { ...weatherData, seasonData, coords };
};

module.exports = { generateTripPlan, getDestinationWeather, CURRENCY_RATES };