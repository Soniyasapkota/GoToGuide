// src/pages/budget/BudgetDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Wallet, TrendingUp, Calendar, MoreVertical, Trash2,
  Edit3, ChevronRight, Flame, PiggyBank, CreditCard,
  AlertCircle, CheckCircle2, Loader2, Users
} from 'lucide-react';
import { getMyBudgets, deleteBudget, updateBudget } from '../../config/budgetApi';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const SYM = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', INR: '₹', NPR: 'रू' };

const getHealth = (pct) => {
  if (pct < 70) return { bar: 'bg-emerald-500', text: 'text-emerald-600', badge: 'bg-emerald-50 text-emerald-700', label: 'On Track',     icon: CheckCircle2 };
  if (pct < 90) return { bar: 'bg-amber-400',   text: 'text-amber-600',   badge: 'bg-amber-50 text-amber-700',   label: 'Watch Out',    icon: AlertCircle };
  return         { bar: 'bg-rose-500',    text: 'text-rose-600',    badge: 'bg-rose-50 text-rose-700',    label: 'Over Budget',  icon: Flame };
};

// ── Edit Modal ────────────────────────────────────────────────────────────────
const EditModal = ({ budget, onClose, onDone }) => {
  const [form, setForm] = useState({
    name:        budget.name,
    totalBudget: budget.totalBudget,
    currency:    budget.currency,
    startDate:   budget.startDate ? budget.startDate.split('T')[0] : '',
    endDate:     budget.endDate   ? budget.endDate.split('T')[0]   : '',
    notes:       budget.notes || ''
  });
  const [loading, setLoading] = useState(false);

  const save = async () => {
    if (!form.name || !form.totalBudget) return toast.error('Name and budget are required');
    setLoading(true);
    try {
      await updateBudget(budget.id, { ...form, totalBudget: parseFloat(form.totalBudget) });
      toast.success('Budget updated!');
      onDone();
      onClose();
    } catch { toast.error('Failed to update'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-black text-gray-900 mb-5">Edit Budget</h2>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 outline-none text-sm font-medium transition" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Amount</label>
              <input type="number" value={form.totalBudget} onChange={e => setForm(f => ({ ...f, totalBudget: e.target.value }))}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 outline-none text-sm font-medium transition" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Currency</label>
              <select value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 outline-none text-sm font-medium cursor-pointer">
                {Object.keys(SYM).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Start</label>
              <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 outline-none text-sm transition" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">End</label>
              <input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 outline-none text-sm transition" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Notes</label>
            <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2}
              className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 outline-none text-sm resize-none transition" />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition">Cancel</button>
          <button onClick={save} disabled={loading}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white text-sm font-bold hover:opacity-90 disabled:opacity-50 transition">
            {loading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Budget Card ───────────────────────────────────────────────────────────────
const BudgetCard = ({ budget, onDelete, onEdit }) => {
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();
  const sym     = SYM[budget.currency] || budget.currency;
  const spent   = budget.totalSpent || 0;
  const pct     = budget.totalBudget > 0 ? Math.min((spent / budget.totalBudget) * 100, 100) : 0;
  const health  = getHealth(pct);
  const Icon    = health.icon;
  const remaining = budget.totalBudget - spent;
  const daysLeft  = budget.endDate ? Math.max(0, Math.ceil((new Date(budget.endDate) - new Date()) / 86400000)) : null;

  return (
    <div className="group relative bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
      onClick={() => navigate(`/budgets/${budget.id}`)}>
      <div className={`h-1.5 w-full ${health.bar}`} />
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${health.badge}`}>
                <Icon className="w-3 h-3" />{health.label}
              </span>
              {budget.isGroup && (
                <span className="text-xs bg-violet-50 text-violet-600 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                  <Users className="w-3 h-3" /> Group
                </span>
              )}
            </div>
            <h3 className="font-black text-gray-900 text-lg leading-tight truncate">{budget.name}</h3>
          </div>
          <div className="relative ml-2 flex-shrink-0" onClick={e => e.stopPropagation()}>
            <button onClick={() => setMenu(!menu)} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors">
              <MoreVertical className="w-4 h-4" />
            </button>
            {menu && (
              <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-xl border border-gray-100 z-20 min-w-[140px] overflow-hidden">
                <button onClick={() => { setMenu(false); onEdit(budget); }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                  <Edit3 className="w-4 h-4" /> Edit
                </button>
                <button onClick={() => { setMenu(false); onDelete(budget.id, budget.name); }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 transition-colors">
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mb-3">
          <div className="flex items-baseline gap-1 mb-0.5">
            <span className="text-2xl font-black text-gray-900">{sym}{spent.toLocaleString()}</span>
            <span className="text-gray-400 text-sm">/ {sym}{budget.totalBudget.toLocaleString()}</span>
          </div>
          <p className={`text-sm font-semibold ${remaining < 0 ? 'text-rose-600' : 'text-gray-400'}`}>
            {remaining < 0 ? `${sym}${Math.abs(remaining).toLocaleString()} over` : `${sym}${remaining.toLocaleString()} left`}
          </p>
        </div>

        <div className="mb-4">
          <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-700 ${health.bar}`} style={{ width: `${pct}%` }} />
          </div>
          <div className="flex justify-between mt-1">
            <span className={`text-xs font-bold ${health.text}`}>{pct.toFixed(0)}% used</span>
            {daysLeft !== null && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {daysLeft === 0 ? 'Ends today' : `${daysLeft}d left`}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-gray-50">
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5" /> {budget._count?.expenses || 0} expenses
            </span>
            {budget.participants?.length > 1 && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> {budget.participants.length}
              </span>
            )}
          </div>
          <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all" />
        </div>
      </div>
    </div>
  );
};

// ── Stats Bar ─────────────────────────────────────────────────────────────────
const StatsBar = ({ budgets }) => {
  const totalBudget = budgets.reduce((s, b) => s + b.totalBudget, 0);
  const totalSpent  = budgets.reduce((s, b) => s + (b.totalSpent || 0), 0);
  const overCount   = budgets.filter(b => (b.totalSpent || 0) > b.totalBudget).length;

  return (
    <div className="grid grid-cols-3 gap-4 mb-8">
      {[
        { icon: Wallet,     label: 'Total Budget',   value: `$${totalBudget.toLocaleString()}`, grad: 'from-violet-500 to-purple-600' },
        { icon: TrendingUp, label: 'Total Spent',    value: `$${totalSpent.toLocaleString()}`,  grad: 'from-rose-400 to-pink-500' },
        { icon: overCount > 0 ? AlertCircle : PiggyBank,
          label: overCount > 0 ? 'Over Budget' : 'Active',
          value: overCount > 0 ? overCount : budgets.length,
          grad: overCount > 0 ? 'from-amber-400 to-orange-500' : 'from-emerald-400 to-teal-500' }
      ].map(({ icon: Icon, label, value, grad }) => (
        <div key={label} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3">
          <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${grad} flex items-center justify-center flex-shrink-0 shadow-sm`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">{label}</p>
            <p className="text-xl font-black text-gray-900">{value}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

// ── Page ──────────────────────────────────────────────────────────────────────
const BudgetDashboard = () => {
  const navigate = useNavigate();
  const [budgets,     setBudgets]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [editBudget,  setEditBudget]  = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getMyBudgets();
      setBudgets(res.data.data.budgets || []);
    } catch { toast.error('Failed to load budgets'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? All expenses will also be deleted.`)) return;
    try { await deleteBudget(id); toast.success('Deleted'); setBudgets(prev => prev.filter(b => b.id !== id)); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 py-8">
        <div className="max-w-6xl mx-auto px-4">

          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-black text-gray-900 tracking-tight">Budget<span className="text-violet-500">.</span></h1>
              <p className="text-gray-400 text-sm mt-0.5">Track every penny, travel smarter</p>
            </div>
            <button onClick={() => navigate('/budgets/create')}
              className="bg-gradient-to-r from-violet-500 to-purple-600 text-white px-5 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 hover:opacity-90 shadow-lg shadow-violet-200 transition-all hover:-translate-y-0.5">
              <Plus className="w-5 h-5" /> New Budget
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-32"><Loader2 className="w-8 h-8 animate-spin text-violet-500" /></div>
          ) : budgets.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 p-20 text-center shadow-sm">
              <div className="w-20 h-20 bg-gradient-to-br from-violet-100 to-purple-100 rounded-3xl flex items-center justify-center mx-auto mb-5">
                <PiggyBank className="w-10 h-10 text-violet-500" />
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-2">No budgets yet</h3>
              <p className="text-gray-400 mb-7 max-w-sm mx-auto">Create your first travel budget and start tracking expenses.</p>
              <button onClick={() => navigate('/budgets/create')}
                className="bg-gradient-to-r from-violet-500 to-purple-600 text-white px-10 py-3.5 rounded-2xl font-bold hover:opacity-90 shadow-lg shadow-violet-200 transition">
                Create Your First Budget
              </button>
            </div>
          ) : (
            <>
              <StatsBar budgets={budgets} />
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {budgets.map(b => (
                  <BudgetCard key={b.id} budget={b} onDelete={handleDelete} onEdit={setEditBudget} />
                ))}
                <button onClick={() => navigate('/budgets/create')}
                  className="bg-white/60 rounded-2xl border-2 border-dashed border-gray-200 p-6 flex flex-col items-center justify-center gap-3 hover:border-violet-300 hover:bg-violet-50/30 transition-all group min-h-[200px]">
                  <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center group-hover:bg-violet-100 transition-colors">
                    <Plus className="w-6 h-6 text-gray-400 group-hover:text-violet-500 transition-colors" />
                  </div>
                  <span className="text-sm font-semibold text-gray-400 group-hover:text-violet-500 transition-colors">New Budget</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {editBudget && <EditModal budget={editBudget} onClose={() => setEditBudget(null)} onDone={load} />}
    </Layout>
  );
};

export default BudgetDashboard;