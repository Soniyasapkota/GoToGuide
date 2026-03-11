// src/pages/budget/CreateBudget.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Wallet, Calendar, StickyNote, Sparkles, Users, Plus, X, Search, Loader2 } from 'lucide-react';
import { createBudget, searchUsersForSplit } from '../../config/budgetApi';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const CURRENCIES = [
  { code: 'USD', symbol: '$'  },
  { code: 'EUR', symbol: '€'  },
  { code: 'GBP', symbol: '£'  },
  { code: 'JPY', symbol: '¥'  },
  { code: 'INR', symbol: '₹'  },
  { code: 'NPR', symbol: 'रू' },
];

const TEMPLATES = [
  { name: 'Weekend Getaway',  budget: 500,  emoji: '🏖️' },
  { name: 'Euro Trip',        budget: 3000, emoji: '🗼' },
  { name: 'Asia Backpacking', budget: 2000, emoji: '🎋' },
  { name: 'Business Trip',    budget: 1500, emoji: '💼' },
];

// ── User Search Dropdown ──────────────────────────────────────────────────────
const UserSearchInput = ({ onSelect, excludeIds = [] }) => {
  const [q,       setQ]       = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q.trim() || q.length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchUsersForSplit(q);
        setResults((res.data.data?.users || []).filter(u => !excludeIds.includes(u.id)));
      } catch { setResults([]); }
      finally { setLoading(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [q, excludeIds.join(',')]);

  return (
    <div className="relative">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name or email..."
        className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none transition text-sm" />
      {loading && <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 animate-spin" />}
      {results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-2xl border border-gray-100 shadow-xl z-30 overflow-hidden">
          {results.map(u => (
            <button key={u.id} type="button" onClick={() => { onSelect(u); setQ(''); setResults([]); }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-violet-50 transition-colors text-left">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white text-xs font-black flex-shrink-0">
                {u.name[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">{u.name}</p>
                <p className="text-xs text-gray-400 truncate">{u.email}</p>
              </div>
              <Plus className="w-4 h-4 text-violet-400" />
            </button>
          ))}
        </div>
      )}
      {q.length >= 2 && !loading && results.length === 0 && (
        <div className="absolute top-full left-0 mt-1 text-xs text-gray-400 px-3 py-2 bg-white rounded-xl border border-gray-100 shadow-sm">No users found</div>
      )}
    </div>
  );
};

// ── Page ──────────────────────────────────────────────────────────────────────
const CreateBudget = () => {
  const navigate = useNavigate();
  const [loading,       setLoading]       = useState(false);
  const [isGroup,       setIsGroup]       = useState(false);
  const [participants,  setParticipants]  = useState([]);
  const [contributions, setContributions] = useState({});
  const [form, setForm] = useState({ name: '', totalBudget: '', currency: 'USD', startDate: '', endDate: '', notes: '' });

  const sym         = CURRENCIES.find(c => c.code === form.currency)?.symbol || '';
  const totalCount  = participants.length + 1; // +1 for creator
  const shareAmount = form.totalBudget && totalCount > 0
    ? (parseFloat(form.totalBudget) / totalCount).toFixed(2)
    : null;

  const addParticipant = (user) => {
    if (participants.find(p => p.id === user.id)) return;
    setParticipants(prev => [...prev, user]);
  };

  const removeParticipant = (id) => {
    setParticipants(prev => prev.filter(p => p.id !== id));
    setContributions(prev => { const n = { ...prev }; delete n[id]; return n; });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.totalBudget) return toast.error('Name and budget amount are required');
    if (parseFloat(form.totalBudget) <= 0) return toast.error('Budget must be greater than 0');
    setLoading(true);
    try {
      const contribArray = Object.entries(contributions)
        .filter(([, amt]) => parseFloat(amt) > 0)
        .map(([userId, amount]) => ({ userId, amount: parseFloat(amount), note: 'Initial contribution' }));

      const res = await createBudget({
        ...form,
        totalBudget:    parseFloat(form.totalBudget),
        isGroup:        isGroup || participants.length > 0,
        participantIds: participants.map(p => p.id),
        contributions:  contribArray,
      });
      toast.success('Budget created! 🎉');
      navigate(`/budgets/${res.data.data.budget.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create budget');
    } finally { setLoading(false); }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 py-8">
        <div className="max-w-xl mx-auto px-4">
          <button type="button" onClick={() => navigate('/budgets')}
            className="flex items-center gap-2 text-gray-500 text-sm mb-8 hover:text-gray-900 transition-colors font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Budgets
          </button>

          {/* Header */}
          <div className="bg-gradient-to-r from-violet-500 to-purple-600 rounded-3xl p-6 mb-6 text-white shadow-xl shadow-violet-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl font-black">Create Budget</h1>
                <p className="text-violet-200 text-sm">Set up your travel spending plan</p>
              </div>
            </div>
          </div>

          {/* Templates */}
          <div className="mb-6">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Quick Templates
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {TEMPLATES.map(t => (
                <button key={t.name} type="button"
                  onClick={() => setForm(f => ({ ...f, name: t.name, totalBudget: t.budget }))}
                  className="flex-shrink-0 flex items-center gap-2 bg-white border border-gray-100 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-violet-300 hover:text-violet-600 hover:bg-violet-50 transition-all shadow-sm">
                  <span>{t.emoji}</span><span>{t.name}</span>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* ── Budget Details ── */}
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-5">
              <h2 className="font-black text-gray-900">Budget Details</h2>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 block">Budget Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g., Pokhara Trip 2025"
                  className="w-full px-4 py-3.5 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none transition text-sm font-medium placeholder-gray-300" required />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 block">Total Budget *</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-lg">{sym}</span>
                    <input type="number" step="0.01" min="0" value={form.totalBudget}
                      onChange={e => setForm(f => ({ ...f, totalBudget: e.target.value }))} placeholder="0.00"
                      className="w-full pl-10 pr-4 py-3.5 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none transition text-sm font-medium" required />
                  </div>
                  <select value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}
                    className="px-4 py-3.5 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none transition text-sm font-bold text-gray-700 cursor-pointer">
                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} {c.symbol}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 block flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Travel Dates (optional)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-xs text-gray-400 mb-1 block">Start</span>
                    <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none transition text-sm" />
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 mb-1 block">End</span>
                    <input type="date" value={form.endDate} min={form.startDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none transition text-sm" />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 block flex items-center gap-1.5">
                  <StickyNote className="w-3.5 h-3.5" /> Notes (optional)
                </label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="What's this budget for?" rows={2}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none transition text-sm resize-none" />
              </div>
            </div>

            {/* ── Group Trip ── */}
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-violet-50 rounded-xl flex items-center justify-center">
                    <Users className="w-5 h-5 text-violet-500" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">Group Trip</p>
                    <p className="text-xs text-gray-400">Split expenses with other travellers</p>
                  </div>
                </div>
                <div onClick={() => setIsGroup(v => !v)}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer flex-shrink-0 ${isGroup ? 'bg-violet-500' : 'bg-gray-200'}`}>
                  <div className={`w-4 h-4 bg-white rounded-full shadow mt-1 transition-transform ${isGroup ? 'translate-x-7' : 'translate-x-1'}`} />
                </div>
              </label>

              {(isGroup || participants.length > 0) && (
                <div className="mt-5 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 block">Add Participants</label>
                    <UserSearchInput onSelect={addParticipant} excludeIds={participants.map(p => p.id)} />
                  </div>

                  {participants.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
                        {totalCount} participants
                        {shareAmount && <span className="ml-2 normal-case font-semibold text-violet-500">— {sym}{shareAmount} each</span>}
                      </p>

                      {/* Creator row */}
                      <div className="flex items-center gap-3 bg-violet-50 border border-violet-100 rounded-xl px-3 py-2.5">
                        <div className="w-7 h-7 rounded-lg bg-violet-500 flex items-center justify-center text-white text-xs font-black">Y</div>
                        <span className="text-sm font-semibold text-violet-700 flex-1">You (creator)</span>
                        <span className="text-xs text-violet-400">always included</span>
                      </div>

                      {participants.map(p => (
                        <div key={p.id} className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2.5">
                          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white text-xs font-black flex-shrink-0">
                            {p.name[0].toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-800 truncate">{p.name}</p>
                            <p className="text-xs text-gray-400 truncate">{p.email}</p>
                          </div>
                          <button type="button" onClick={() => removeParticipant(p.id)}
                            className="p-1 text-gray-300 hover:text-rose-400 hover:bg-rose-50 rounded-lg transition-colors">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Initial contributions */}
                  {participants.length > 0 && (
                    <div>
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Initial Contributions (optional)</label>
                      <p className="text-xs text-gray-400 mb-3">Record payments already made.</p>
                      <div className="space-y-2">
                        {participants.map(p => (
                          <div key={p.id} className="flex items-center gap-3">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white text-xs font-black flex-shrink-0">
                              {p.name[0].toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-gray-700 flex-1 truncate">{p.name}</span>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">{sym}</span>
                              <input type="number" step="0.01" min="0"
                                value={contributions[p.id] || ''}
                                onChange={e => setContributions(prev => ({ ...prev, [p.id]: e.target.value }))}
                                placeholder="0.00"
                                className="w-28 pl-7 pr-3 py-2 bg-white rounded-xl border-2 border-gray-100 focus:border-violet-400 outline-none text-sm font-bold text-right transition" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Preview */}
            {form.name && form.totalBudget && (
              <div className="bg-violet-50 border border-violet-100 rounded-2xl p-4">
                <p className="text-xs font-bold text-violet-600 mb-1">Preview</p>
                <p className="font-black text-gray-900 text-lg">{form.name}</p>
                <p className="text-violet-600 font-bold text-2xl">
                  {sym}{parseFloat(form.totalBudget || 0).toLocaleString()}{' '}
                  <span className="text-sm font-medium text-gray-400">{form.currency}</span>
                </p>
                {participants.length > 0 && (
                  <p className="text-sm text-violet-500 mt-1 font-medium">{totalCount} participants · {sym}{shareAmount} each</p>
                )}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-violet-500 to-purple-600 text-white py-4 rounded-2xl font-black text-base hover:opacity-90 disabled:opacity-50 transition-all shadow-lg shadow-violet-200">
              {loading ? 'Creating...' : '✨ Create Budget'}
            </button>
          </form>
        </div>
      </div>
      <style>{`.scrollbar-hide::-webkit-scrollbar{display:none}.scrollbar-hide{-ms-overflow-style:none;scrollbar-width:none}`}</style>
    </Layout>
  );
};

export default CreateBudget;