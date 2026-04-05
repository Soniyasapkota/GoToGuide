import { useState, useEffect } from 'react';
import {
  MapPin, Clock, Users, DollarSign, CheckCircle, XCircle,
  Eye, Calendar, Navigation, ChevronRight, X
} from 'lucide-react';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../layout/Layout';
import { formatUSD } from '../../utils/currency.jsx';

// ─── Detail Modal ──────────────────────────────────────────────────────────
const TourDetailModal = ({ tour, onClose, onApprove, onReject }) => {
  if (!tour) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto"
      onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-2xl w-full my-8 shadow-2xl" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-100">
          <div className="flex-1 pr-4">
            <h2 className="text-xl font-bold text-gray-900 mb-1">{tour.title}</h2>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <MapPin className="w-4 h-4 text-orange-500" /> {tour.destination}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={tour.verificationStatus} />
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Images */}
          {tour.images?.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {tour.images.slice(0, 3).map((img, i) => (
                <img key={i} src={img} alt={`Tour ${i + 1}`}
                  className="w-full h-28 object-cover rounded-xl" />
              ))}
            </div>
          )}

          {/* Quick stats */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { icon: Clock,       label: 'Duration',   value: `${tour.duration} days` },
              { icon: Users,       label: 'Max group',  value: tour.maxGroupSize },
              { icon: DollarSign,  label: 'Price',      value: formatUSD(tour.price) },
              { icon: MapPin,      label: 'Difficulty', value: tour.difficulty },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-gray-50 rounded-xl p-3 text-center">
                <Icon className="w-4 h-4 text-orange-500 mx-auto mb-1" />
                <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                <p className="text-sm font-bold text-gray-900">{value}</p>
              </div>
            ))}
          </div>

          {/* Guide */}
          <div className="bg-orange-50 rounded-xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-orange-700 font-bold">{tour.guide?.name?.[0]?.toUpperCase()}</span>
            </div>
            <div>
              <p className="font-semibold text-gray-900">{tour.guide?.name}</p>
              <p className="text-sm text-gray-500">{tour.guide?.email}</p>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
            <p className="text-sm text-gray-600 leading-relaxed">{tour.description}</p>
          </div>

          {/* Inclusions / Exclusions */}
          {(tour.inclusions?.length > 0 || tour.exclusions?.length > 0) && (
            <div className="grid md:grid-cols-2 gap-4">
              {tour.inclusions?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm">✓ Inclusions</h3>
                  <ul className="space-y-1">
                    {tour.inclusions.map((item, i) => (
                      <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                        <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0 mt-0.5" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {tour.exclusions?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm">✗ Exclusions</h3>
                  <ul className="space-y-1">
                    {tour.exclusions.map((item, i) => (
                      <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                        <XCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Map */}
          {tour.mapData?.center && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Navigation className="w-4 h-4 text-orange-500" /> Tour Route
              </h3>
              <div className="bg-gray-100 rounded-xl h-40 flex items-center justify-center text-sm text-gray-500">
                Map: {tour.mapData.center.lat?.toFixed(4)}, {tour.mapData.center.lng?.toFixed(4)}
                {tour.mapData.markers?.length > 0 && ` · ${tour.mapData.markers.length} waypoints`}
              </div>
            </div>
          )}

          {/* Actions */}
          {tour.verificationStatus === 'PENDING' && (
            <div className="flex gap-3 pt-2 border-t border-gray-100">
              <button onClick={onClose}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold transition-colors text-sm">
                Close
              </button>
              <button onClick={() => onApprove(tour.id)}
                className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-semibold transition-colors text-sm">
                <CheckCircle className="w-4 h-4" /> Approve
              </button>
              <button onClick={() => onReject(tour.id)}
                className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-semibold transition-colors text-sm">
                <XCircle className="w-4 h-4" /> Reject
              </button>
            </div>
          )}
          {tour.verificationStatus !== 'PENDING' && (
            <button onClick={onClose}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold transition-colors text-sm">
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Status Badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const cfg = {
    APPROVED: { bg: 'bg-green-100 text-green-700', icon: CheckCircle, label: 'Approved' },
    REJECTED: { bg: 'bg-red-100 text-red-700',     icon: XCircle,     label: 'Rejected' },
    PENDING:  { bg: 'bg-yellow-100 text-yellow-700', icon: Clock,      label: 'Pending' },
  };
  const c = cfg[status] || cfg.PENDING;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${c.bg}`}>
      <c.icon className="w-3 h-3" /> {c.label}
    </span>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const AdminTourVerification = () => {
  const [tours, setTours] = useState([]);
  const [selectedTour, setSelectedTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  useEffect(() => { fetchTours(); }, [filter]);

  const fetchTours = async () => {
    setLoading(true);
    try {
      const endpoint = filter === 'pending'
        ? '/api/admin/tours/pending'
        : `/api/admin/tours${filter !== 'all' ? `?status=${filter.toUpperCase()}` : ''}`;
      const res = await axios.get(endpoint);
      setTours(res.data.data.tours);
    } catch { toast.error('Failed to load tours'); }
    finally { setLoading(false); }
  };

  const viewDetails = async (tourId) => {
    try {
      const res = await axios.get(`/api/admin/tours/${tourId}`);
      setSelectedTour(res.data.data.tour);
    } catch { toast.error('Failed to load tour details'); }
  };

  const handleApprove = async (tourId) => {
    if (!confirm('Approve this tour?')) return;
    try {
      await axios.put(`/api/admin/tours/${tourId}/approve`);
      toast.success('Tour approved! Guide has been notified.');
      setSelectedTour(null);
      fetchTours();
    } catch (error) { toast.error(error.response?.data?.message || 'Failed to approve'); }
  };

  const handleReject = async (tourId) => {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;
    try {
      await axios.put(`/api/admin/tours/${tourId}/reject`, { reason });
      toast.success('Tour rejected. Guide has been notified.');
      setSelectedTour(null);
      fetchTours();
    } catch (error) { toast.error(error.response?.data?.message || 'Failed to reject'); }
  };

  const counts = {
    pending:  tours.filter(t => t.verificationStatus === 'PENDING').length,
    approved: tours.filter(t => t.verificationStatus === 'APPROVED').length,
    rejected: tours.filter(t => t.verificationStatus === 'REJECTED').length,
  };

  const FILTERS = [
    { key: 'pending',  label: 'Pending',   count: counts.pending },
    { key: 'all',      label: 'All Tours',  count: null },
    { key: 'approved', label: 'Approved',   count: null },
    { key: 'rejected', label: 'Rejected',   count: null },
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-white py-8">
        <div className="max-w-5xl mx-auto px-4">

          {/* Page header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-1">
              <MapPin className="w-6 h-6 text-orange-600" /> Tour Verification
            </h1>
            <p className="text-gray-500 text-sm">Review and approve tours submitted by guides</p>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-7">
            {[
              { label: 'Total',    value: tours.length,    bg: 'bg-white',        text: 'text-gray-900' },
              { label: 'Pending',  value: counts.pending,  bg: 'bg-yellow-50',    text: 'text-yellow-700', border: 'border-yellow-200' },
              { label: 'Approved', value: counts.approved, bg: 'bg-green-50',     text: 'text-green-700',  border: 'border-green-200' },
              { label: 'Rejected', value: counts.rejected, bg: 'bg-red-50',       text: 'text-red-700',    border: 'border-red-200' },
            ].map(({ label, value, bg, text, border }) => (
              <div key={label} className={`${bg} rounded-xl p-5 shadow-sm border ${border || 'border-gray-100'}`}>
                <p className={`text-3xl font-bold ${text} mb-1`}>{value}</p>
                <p className={`text-sm font-medium ${text}`}>{label}</p>
              </div>
            ))}
          </div>

          {/* Filter tabs */}
          <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm border border-gray-100 mb-6 w-fit">
            {FILTERS.map(({ key, label, count }) => (
              <button key={key} onClick={() => setFilter(key)}
                className={`flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  filter === key ? 'bg-orange-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}>
                {label}
                {count > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${filter === key ? 'bg-white/20' : 'bg-orange-100 text-orange-700'}`}>
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tours list */}
          {loading ? (
            <div className="flex items-center justify-center py-24">
              <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : tours.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-16 text-center">
              <CheckCircle className="w-14 h-14 text-gray-200 mx-auto mb-4" />
              <p className="font-semibold text-gray-500">No {filter} tours found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {tours.map(tour => (
                <div key={tour.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-orange-200 hover:shadow-md transition-all">
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-4">

                      {/* Tour image thumbnail */}
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-orange-50 flex-shrink-0">
                        {tour.images?.[0]
                          ? <img src={tour.images[0]} alt={tour.title} className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center"><MapPin className="w-8 h-8 text-orange-200" /></div>}
                      </div>

                      {/* Main info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-bold text-gray-900 truncate">{tour.title}</h3>
                          <StatusBadge status={tour.verificationStatus} />
                        </div>

                        <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-2">
                          <MapPin className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" />
                          <span className="truncate">{tour.destination}</span>
                        </div>

                        <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{tour.duration}d</span>
                          <span className="flex items-center gap-1"><Users className="w-3 h-3" />Max {tour.maxGroupSize}</span>
                          <span className="flex items-center gap-1 font-semibold text-orange-600"><DollarSign className="w-3 h-3" />{formatUSD(tour.price)}</span>
                          <span className={`px-2 py-0.5 rounded-full font-semibold ${
                            tour.difficulty?.toLowerCase() === 'easy' ? 'bg-green-100 text-green-700' :
                            tour.difficulty?.toLowerCase() === 'moderate' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'}`}>
                            {tour.difficulty}
                          </span>
                        </div>
                      </div>

                      {/* Right: guide + date */}
                      <div className="text-right flex-shrink-0 hidden sm:block">
                        <p className="text-sm font-semibold text-gray-700">{tour.guide?.name}</p>
                        <p className="text-xs text-gray-400">{tour.guide?.email}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          <Calendar className="w-3 h-3 inline mr-1" />
                          {new Date(tour.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Description preview */}
                    <p className="text-sm text-gray-500 mt-3 line-clamp-2">{tour.description}</p>

                    {/* Actions */}
                    <div className="flex gap-2 mt-4 pt-4 border-t border-gray-50">
                      <button onClick={() => viewDetails(tour.id)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-semibold transition-colors">
                        <Eye className="w-4 h-4" /> View Details
                      </button>
                      {tour.verificationStatus === 'PENDING' && (
                        <>
                          <button onClick={() => handleApprove(tour.id)}
                            className="flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition-colors">
                            <CheckCircle className="w-4 h-4" /> Approve
                          </button>
                          <button onClick={() => handleReject(tour.id)}
                            className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition-colors">
                            <XCircle className="w-4 h-4" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail modal */}
      {selectedTour && (
        <TourDetailModal
          tour={selectedTour}
          onClose={() => setSelectedTour(null)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </Layout>
  );
};

export default AdminTourVerification;