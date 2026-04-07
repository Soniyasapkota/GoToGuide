import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Calendar, DollarSign, Users, ArrowLeft, Sparkles,
  Trash2, Eye, Clock, Loader, AlertCircle, ChevronDown, ChevronUp,
  Hotel, Utensils, Info, CheckCircle, ExternalLink, Sun,
  CloudRain, Snowflake, Star, Languages, Navigation
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';

const CURRENCIES = {
  USD: { symbol: '$',   name: 'US Dollar',        flag: '🇺🇸' },
  NPR: { symbol: 'रू',  name: 'Nepali Rupee',      flag: '🇳🇵' },
  EUR: { symbol: '€',   name: 'Euro',              flag: '🇪🇺' },
  GBP: { symbol: '£',   name: 'British Pound',     flag: '🇬🇧' },
  INR: { symbol: '₹',   name: 'Indian Rupee',      flag: '🇮🇳' },
  AUD: { symbol: 'A$',  name: 'Australian Dollar', flag: '🇦🇺' },
  CAD: { symbol: 'C$',  name: 'Canadian Dollar',   flag: '🇨🇦' },
  CNY: { symbol: '¥',   name: 'Chinese Yuan',      flag: '🇨🇳' },
};

const SeasonIcon = ({ season }) => {
  const icons = {
    spring: <Sun className="w-4 h-4 text-yellow-500" />,
    summer: <CloudRain className="w-4 h-4 text-blue-500" />,
    autumn: <Sun className="w-4 h-4 text-orange-500" />,
    winter: <Snowflake className="w-4 h-4 text-sky-400" />
  };
  return icons[season] || <Sun className="w-4 h-4" />;
};

const RatingStars = ({ rating }) => (
  <div className="flex gap-0.5">
    {[1,2,3,4,5].map(i => (
      <Star key={i} className={`w-3 h-3 ${i <= rating ? 'fill-orange-400 text-orange-400' : 'text-gray-300'}`} />
    ))}
  </div>
);

const MapLink = ({ url, label = 'Open in Maps', compact = false }) => {
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-all font-medium group ${compact ? 'text-xs px-2 py-1' : 'text-sm px-3 py-1.5'}`}>
      <Navigation className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} group-hover:scale-110 transition-transform`} />
      {!compact && <span>{label}</span>}
      <ExternalLink className={`${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} opacity-60`} />
    </a>
  );
};

const TripCard = ({ plan, onDelete, onView }) => {
  const tripPlan = plan.planData;
  const currencySymbol = tripPlan?.currency?.symbol || '$';
  const createdAt = new Date(plan.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-lg transition-all">
      <div className="bg-gradient-to-r from-orange-500 to-amber-400 p-5">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-white mb-1">{tripPlan?.tripTitle || `Trip to ${plan.destination}`}</h3>
            <div className="flex items-center gap-2 text-orange-100 text-sm">
              <MapPin className="w-3.5 h-3.5" />
              <span>{plan.destination}, Nepal</span>
            </div>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-xl px-3 py-1.5 text-center">
            <div className="text-xl font-bold text-white">{plan.days}</div>
            <div className="text-xs text-orange-100">days</div>
          </div>
        </div>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="text-center p-3 bg-gray-50 rounded-xl">
            <DollarSign className="w-4 h-4 text-green-600 mx-auto mb-1" />
            <div className="text-xs font-semibold text-gray-700">{currencySymbol}{plan.budget}</div>
            <div className="text-xs text-gray-400">Budget</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-xl">
            <Users className="w-4 h-4 text-blue-600 mx-auto mb-1" />
            <div className="text-xs font-semibold text-gray-700 capitalize">{plan.groupType}</div>
            <div className="text-xs text-gray-400">Group</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-xl">
            <Calendar className="w-4 h-4 text-purple-600 mx-auto mb-1" />
            <div className="text-xs font-semibold text-gray-700">{createdAt}</div>
            <div className="text-xs text-gray-400">Created</div>
          </div>
        </div>

        {plan.startDate && plan.endDate && (
          <div className="flex items-center gap-2 text-sm text-gray-600 bg-blue-50 rounded-lg px-3 py-2 mb-4">
            <Calendar className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <span>{new Date(plan.startDate).toLocaleDateString()} → {new Date(plan.endDate).toLocaleDateString()}</span>
          </div>
        )}

        {tripPlan?.overview && (
          <p className="text-sm text-gray-600 mb-4 line-clamp-2">{tripPlan.overview}</p>
        )}

        <div className="flex gap-2">
          <button onClick={() => onView(plan)}
            className="flex-1 flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white py-2.5 rounded-xl font-semibold text-sm transition-colors">
            <Eye className="w-4 h-4" />View Plan
          </button>
          <button onClick={() => onDelete(plan.id)}
            className="flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

const TripDetailView = ({ plan, onBack }) => {
  const tripPlan = plan.planData;
  const [expandedDay, setExpandedDay] = useState(0);
  const currCode = tripPlan?.currency?.symbol ? Object.keys(CURRENCIES).find(k => CURRENCIES[k].symbol === tripPlan.currency.symbol) || 'USD' : 'USD';

  if (!tripPlan) return (
    <div className="text-center py-20 text-gray-500">Trip data not available.</div>
  );

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 text-white rounded-3xl p-8 shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative">
          <button onClick={onBack} className="flex items-center gap-2 text-orange-100 hover:text-white mb-4 text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" />Back to my trips
          </button>
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">{tripPlan.tripTitle}</h1>
              <p className="text-orange-100 leading-relaxed">{tripPlan.overview}</p>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-2xl px-4 py-2 text-center ml-4 flex-shrink-0">
              <div className="text-2xl font-bold">{tripPlan.days?.length || plan.days}</div>
              <div className="text-xs text-orange-100">days</div>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
            {[
              { icon: MapPin,     label: 'Destination', val: plan.destination },
              { icon: DollarSign, label: 'Budget',      val: `${plan.budget}` },
              { icon: Users,      label: 'Group',       val: plan.groupType?.charAt(0).toUpperCase() + plan.groupType?.slice(1) },
              { icon: Calendar,   label: 'Created',     val: new Date(plan.createdAt).toLocaleDateString() }
            ].map(({ icon: Icon, label, val }) => (
              <div key={label} className="bg-white/15 backdrop-blur-sm rounded-xl p-3">
                <Icon className="w-5 h-5 mb-1 opacity-80" />
                <div className="font-bold text-sm truncate">{val}</div>
                <div className="text-xs text-orange-100">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Season */}
      {tripPlan.seasonData && (
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">
              <Sun className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-emerald-900">Best Time to Visit {plan.destination}</h3>
              <p className="text-sm text-emerald-700">Best time: <span className="font-semibold">{tripPlan.seasonData.best}</span></p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(tripPlan.seasonData.seasons).map(([season, info]) => (
              <div key={season} className={`rounded-xl p-3 border-2 ${info.rating >= 4 ? 'border-emerald-300 bg-white' : info.rating >= 3 ? 'border-amber-200 bg-amber-50' : 'border-red-200 bg-red-50'}`}>
                <div className="flex items-center justify-between mb-2"><SeasonIcon season={season} /><RatingStars rating={info.rating} /></div>
                <div className="font-bold text-xs text-gray-800 capitalize mb-0.5">{season}</div>
                <div className="text-xs text-gray-500 mb-1">{info.months}</div>
                <div className="text-xs text-gray-600 leading-tight">{info.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Budget */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
        <h2 className="text-xl font-bold text-gray-900 mb-5 flex items-center gap-2">
          <DollarSign className="w-6 h-6 text-green-600" />Budget Breakdown
        </h2>
        <div className="grid md:grid-cols-2 gap-3 mb-4">
          {[
            { label: '🏨 Accommodation', val: tripPlan.budgetBreakdown?.accommodation },
            { label: '🍽️ Food',           val: tripPlan.budgetBreakdown?.food },
            { label: '🎯 Activities',     val: tripPlan.budgetBreakdown?.activities },
            { label: '🚗 Transport',      val: tripPlan.budgetBreakdown?.transportation }
          ].map(({ label, val }) => (
            <div key={label} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
              <span className="text-gray-700 font-medium">{label}</span>
              <span className="font-bold text-gray-900">{val}</span>
            </div>
          ))}
        </div>
        <div className="p-4 bg-gradient-to-r from-orange-50 to-amber-50 border-2 border-orange-200 rounded-xl">
          <div className="flex justify-between items-center">
            <span className="text-lg font-bold text-gray-900">Total Estimated Cost</span>
            <span className="text-2xl font-extrabold text-orange-600">{tripPlan.budgetBreakdown?.total}</span>
          </div>
        </div>
      </div>

      {/* Itinerary — collapsible days */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
          <Calendar className="w-7 h-7 text-orange-600" />
          Day-by-Day Itinerary
          <span className="text-sm font-normal text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{tripPlan.days?.length} days</span>
        </h2>
        <div className="space-y-4">
          {(tripPlan.days || []).map((day, index) => (
            <div key={index} className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
              <button
                onClick={() => setExpandedDay(expandedDay === index ? -1 : index)}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white/25 rounded-full flex items-center justify-center text-white font-extrabold">{day.day}</div>
                  <div className="text-left">
                    <div className="text-lg font-bold text-white">{day.title}</div>
                    <div className="text-orange-100 text-sm">{day.theme}</div>
                  </div>
                </div>
                {expandedDay === index
                  ? <ChevronUp className="w-5 h-5 text-white" />
                  : <ChevronDown className="w-5 h-5 text-white" />}
              </button>

              {expandedDay === index && (
                <div className="p-6 space-y-5">
                  <div className="space-y-3">
                    {(day.activities || []).map((activity, actIndex) => (
                      <div key={actIndex} className="border border-gray-100 rounded-xl p-4 hover:border-orange-200 transition-all">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Clock className="w-6 h-6 text-orange-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                              <div>
                                <span className="text-xs font-bold text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full">{activity.time}</span>
                                <h4 className="text-base font-bold text-gray-900 mt-1">{activity.title}</h4>
                              </div>
                              <div className="text-right">
                                <div className="text-sm text-gray-400">{activity.duration}</div>
                                <div className="font-bold text-green-600">{activity.cost}</div>
                              </div>
                            </div>
                            <p className="text-gray-600 text-sm mb-2">{activity.description}</p>
                            <div className="flex flex-wrap items-center gap-3">
                              <div className="flex items-center gap-1 text-sm text-gray-500">
                                <MapPin className="w-3.5 h-3.5 text-orange-400" /><span>{activity.location}</span>
                              </div>
                              <MapLink url={activity.googleMapsUrl} label="Open in Maps" />
                            </div>
                            {activity.tips && (
                              <div className="mt-2 flex items-start gap-2 p-2 bg-sky-50 border border-sky-200 rounded-lg">
                                <Info className="w-4 h-4 text-sky-500 mt-0.5 flex-shrink-0" />
                                <span className="text-xs text-sky-800">{activity.tips}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                    <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <Utensils className="w-4 h-4 text-amber-600" />Meals
                    </h4>
                    <div className="grid md:grid-cols-3 gap-3">
                      {['breakfast','lunch','dinner'].map(mealType => {
                        const meal = day.meals?.[mealType];
                        const emojis = { breakfast:'☕', lunch:'🍽️', dinner:'🌙' };
                        return (
                          <div key={mealType} className="bg-white rounded-lg p-3 border border-amber-100">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-gray-500 uppercase">{emojis[mealType]} {mealType}</span>
                              {meal?.googleMapsUrl && <MapLink url={meal.googleMapsUrl} compact />}
                            </div>
                            <div className="font-semibold text-gray-900 text-sm">{meal?.restaurant || meal}</div>
                            {meal?.description && <p className="text-xs text-gray-500 mt-1">{meal.description}</p>}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {day.accommodation && (
                    <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                      <h4 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                        <Hotel className="w-4 h-4 text-blue-600" />Tonight's Stay
                      </h4>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-gray-900">{day.accommodation.name}</span>
                            {day.accommodation.googleMapsUrl && <MapLink url={day.accommodation.googleMapsUrl} label="Find on Maps" />}
                          </div>
                          <div className="text-sm text-gray-500">{day.accommodation.type} · {day.accommodation.location}</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(day.accommodation.amenities || []).map(a => (
                              <span key={a} className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">{a}</span>
                            ))}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="font-extrabold text-blue-700">{day.accommodation.priceRange}</div>
                          <div className="text-xs text-gray-400">per night</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Phrases + info */}
      {tripPlan.nepaliPhrases?.length > 0 && (
        <div className="bg-gradient-to-br from-red-50 to-pink-50 border-2 border-red-200 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Languages className="w-6 h-6 text-red-600" />Useful Nepali Phrases
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {tripPlan.nepaliPhrases.map((p, i) => (
              <div key={i} className="bg-white rounded-xl p-4 border border-red-100">
                <div className="text-lg font-bold text-red-700">{p.phrase}</div>
                <div className="text-sm text-gray-700 font-medium mt-0.5">{p.meaning}</div>
                <div className="text-xs text-gray-400 mt-1 font-mono">/{p.pronunciation}/</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📦 Packing List</h3>
          <ul className="space-y-2">
            {(tripPlan.packingList || []).map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-gray-700 text-sm">
                <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />{item}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-4">⚠️ Safety Tips</h3>
          <ul className="space-y-2">
            {(tripPlan.safetyTips || []).map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-gray-700 text-sm">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />{tip}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

const MyTrips = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const res = await axios.get('/api/trip-planner/my-plans');
      setPlans(res.data.data.plans || []);
    } catch (err) {
      toast.error('Failed to load trip plans');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (planId) => {
    if (!window.confirm('Delete this trip plan?')) return;
    setDeleting(planId);
    try {
      await axios.delete(`/api/trip-planner/${planId}`);
      setPlans(prev => prev.filter(p => p.id !== planId));
      toast.success('Trip plan deleted');
    } catch {
      toast.error('Failed to delete trip plan');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 py-8">
        <div className="max-w-4xl mx-auto px-4">

          {selectedPlan ? (
            <TripDetailView plan={selectedPlan} onBack={() => setSelectedPlan(null)} />
          ) : (
            <>
              <button onClick={() => navigate(-1)}
                className="flex items-center text-orange-600 hover:text-orange-700 mb-6 font-medium group">
                <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />Back
              </button>

              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-orange-500 to-amber-400 rounded-2xl mb-4 shadow-lg">
                  <Calendar className="w-9 h-9 text-white" />
                </div>
                <h1 className="text-4xl font-extrabold text-gray-900 mb-2">My Trip Plans</h1>
                <p className="text-gray-500 text-lg">All your saved Nepal itineraries</p>
              </div>

              {loading ? (
                <div className="text-center py-20">
                  <Loader className="w-10 h-10 text-orange-500 animate-spin mx-auto mb-4" />
                  <p className="text-gray-500">Loading your trips…</p>
                </div>
              ) : plans.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl shadow-lg border border-gray-100">
                  <div className="text-6xl mb-4">🗺️</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">No trips yet</h3>
                  <p className="text-gray-500 mb-6">Generate your first AI-powered Nepal itinerary!</p>
                  <button onClick={() => navigate('/tourist/trip-planner')}
                    className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-600 to-amber-500 text-white px-6 py-3 rounded-xl font-bold hover:from-orange-700 hover:to-amber-600 transition-all shadow-lg">
                    <Sparkles className="w-5 h-5" />Plan a Trip
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <p className="text-gray-500">{plans.length} saved {plans.length === 1 ? 'trip' : 'trips'}</p>
                    <button onClick={() => navigate('/tourist/trip-planner')}
                      className="flex items-center gap-2 bg-gradient-to-r from-orange-600 to-amber-500 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:from-orange-700 hover:to-amber-600 transition-all shadow-md">
                      <Sparkles className="w-4 h-4" />New Trip
                    </button>
                  </div>
                  <div className="grid md:grid-cols-2 gap-6">
                    {plans.map(plan => (
                      <div key={plan.id} className={deleting === plan.id ? 'opacity-50 pointer-events-none' : ''}>
                        <TripCard plan={plan} onDelete={handleDelete} onView={setSelectedPlan} />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default MyTrips;