// src/pages/budget/BudgetDetail.jsx
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Plus, Calendar, Trash2, Edit3, ArrowLeft, Search,
  Users, CheckCircle2, Clock, AlertCircle, ChevronDown, X,
  BarChart3, Loader2, Tag, ArrowRightLeft, Wallet, TrendingUp,
  UserPlus, Receipt, MapPin
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import {
  getBudgetById, getBudgetSummary, getExpenses,
  deleteExpense, addExpense, updateExpense,
  addParticipant, removeParticipant,
  addContribution, deleteContribution,
  searchUsersForSplit
} from '../../config/budgetApi';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

// ─── Constants ────────────────────────────────────────────────────────────────
const SYM = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', INR: '₹', NPR: 'रू' };
const s = (c) => SYM[c] || c;

const CATS = [
  { value: 'FOOD',          label: 'Food',          emoji: '🍔', color: '#10b981' },
  { value: 'TRANSPORT',     label: 'Transport',      emoji: '🚗', color: '#3b82f6' },
  { value: 'ACCOMMODATION', label: 'Stay',           emoji: '🏨', color: '#8b5cf6' },
  { value: 'ACTIVITIES',    label: 'Activities',     emoji: '🎯', color: '#f59e0b' },
  { value: 'SHOPPING',      label: 'Shopping',       emoji: '🛍️', color: '#ec4899' },
  { value: 'ENTERTAINMENT', label: 'Fun',            emoji: '🎭', color: '#14b8a6' },
  { value: 'MEDICAL',       label: 'Medical',        emoji: '💊', color: '#ef4444' },
  { value: 'OTHER',         label: 'Other',          emoji: '📌', color: '#6b7280' },
];
const getCat = (v) => CATS.find(c => c.value === v) || CATS[7];

// ─── Avatar ───────────────────────────────────────────────────────────────────
const Avatar = ({ user, size = 'sm' }) => {
  const cls = { xs: 'w-6 h-6 text-[10px]', sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm' }[size];
  if (user?.profileImage)
    return <img src={user.profileImage} className={`${cls} rounded-xl object-cover flex-shrink-0`} alt={user.name} />;
  return (
    <div className={`${cls} rounded-xl bg-gradient-to-br from-violet-400 to-purple-600 flex items-center justify-center text-white font-black flex-shrink-0`}>
      {(user?.name || '?')[0].toUpperCase()}
    </div>
  );
};

// ─── User Search Dropdown ─────────────────────────────────────────────────────
const UserSearchInput = ({ onSelect, excludeIds = [], placeholder = 'Search by name or email...' }) => {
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
  }, [q]);

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={placeholder}
        className="w-full pl-9 pr-4 py-2.5 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none text-sm transition" />
      {loading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 animate-spin" />}
      {results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-2xl border border-gray-100 shadow-xl z-30 overflow-hidden">
          {results.map(u => (
            <button key={u.id} onClick={() => { onSelect(u); setQ(''); setResults([]); }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-violet-50 transition-colors text-left">
              <Avatar user={u} size="xs" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">{u.name}</p>
                <p className="text-xs text-gray-400 truncate">{u.email}</p>
              </div>
              <Plus className="w-4 h-4 text-violet-400 flex-shrink-0" />
            </button>
          ))}
        </div>
      )}
      {q.length >= 2 && !loading && results.length === 0 && (
        <p className="absolute top-full left-0 mt-1 text-xs text-gray-400 px-3 py-2 bg-white rounded-xl border border-gray-100 shadow-sm">No users found</p>
      )}
    </div>
  );
};

// ─── Expense Modal (Add + Edit) ───────────────────────────────────────────────
const ExpenseModal = ({ budget, participants, currentUser, expense, onClose, onSave }) => {
  const isEdit = !!expense;
  const [loading, setLoading] = useState(false);

  // Build initial payers: if editing, try to reconstruct from splits; else default to current user
  const buildInitialPayers = () => {
    if (isEdit && expense.splits?.length > 0) {
      const payerMap = {};
      expense.splits.forEach(split => {
        const pid = split.payerId || split.payer?.id;
        if (pid && !payerMap[pid]) {
          payerMap[pid] = {
            userId: pid,
            name: split.payer?.name || 'Unknown',
            amount: ''
          };
        }
      });
      const list = Object.values(payerMap);
      if (list.length > 0) return list;
    }
    // Default: current user or expense original payer
    const defaultId = expense?.user?.id || currentUser?.id || '';
    const defaultUser = participants.find(p => p.userId === defaultId);
    return [{ userId: defaultId, name: defaultUser?.user?.name || currentUser?.name || 'You', amount: expense?.amount?.toString() || '' }];
  };

  const [form, setForm] = useState({
    category:     expense?.category    || 'FOOD',
    amount:       expense?.amount      || '',
    description:  expense?.description || '',
    date:         expense?.date ? expense.date.split('T')[0] : new Date().toISOString().split('T')[0],
    location:     expense?.location    || '',
    notes:        expense?.notes       || '',
    splitAmongAll: true,
  });
  const [payers, setPayers] = useState(buildInitialPayers);

  // Keep payer amounts in sync when total amount changes and only one payer
  useEffect(() => {
    if (payers.length === 1) {
      setPayers(prev => [{ ...prev[0], amount: form.amount?.toString() || '' }]);
    }
  }, [form.amount]);

  const addPayer = (user) => {
    if (payers.find(p => p.userId === user.id)) return;
    setPayers(prev => [...prev, { userId: user.id, name: user.name, amount: '' }]);
  };

  const removePayer = (userId) => {
    if (payers.length <= 1) return;
    setPayers(prev => prev.filter(p => p.userId !== userId));
  };

  const updatePayerAmount = (userId, amount) => {
    setPayers(prev => prev.map(p => p.userId === userId ? { ...p, amount } : p));
  };

  const totalPayerAmount = payers.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
  const expenseTotal = parseFloat(form.amount) || 0;
  const payerMismatch = payers.length > 1 && Math.abs(totalPayerAmount - expenseTotal) > 0.01;

  const submit = async () => {
    if (!form.amount || !form.description) return toast.error('Amount and description are required');
    if (payerMismatch) return toast.error(`Payer amounts must sum to ${expenseTotal.toFixed(2)}`);

    // Validate single payer fallback
    const validPayers = payers.filter(p => p.userId);
    if (validPayers.length === 0) return toast.error('At least one payer is required');

    // If only one payer, use single amount
    const paidByUsers = validPayers.map(p => ({
      userId: p.userId,
      amount: parseFloat(p.amount) || expenseTotal
    }));

    setLoading(true);
    try {
      await onSave({
        ...form,
        amount: parseFloat(form.amount),
        paidByUsers,
        paidByUserId: validPayers[0].userId, // backwards compat
      });
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="sm:hidden flex justify-center pt-3 pb-1"><div className="w-10 h-1 bg-gray-200 rounded-full" /></div>
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-black text-gray-900">{isEdit ? 'Edit Expense' : 'Add Expense'}</h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl"><X className="w-5 h-5 text-gray-400" /></button>
          </div>

          {/* Category */}
          <div className="mb-5">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 block">Category</label>
            <div className="grid grid-cols-4 gap-2">
              {CATS.map(cat => (
                <button key={cat.value} type="button" onClick={() => setForm(f => ({ ...f, category: cat.value }))}
                  className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 transition-all ${form.category === cat.value ? 'border-violet-400 bg-violet-50' : 'border-gray-100 hover:border-gray-200'}`}>
                  <span className="text-xl">{cat.emoji}</span>
                  <span className="text-[10px] font-semibold text-gray-600 leading-tight text-center">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Description *</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="e.g., Dinner at local restaurant"
                className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none text-sm font-medium transition" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Amount *</label>
                <input type="number" step="0.01" min="0" value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none text-sm font-medium transition" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Date</label>
                <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none text-sm transition" />
              </div>
            </div>

            {/* Multi-payer section */}
            {participants.length > 0 && (
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">
                  Paid By {payers.length > 1 ? `(${payers.length} people)` : ''}
                </label>

                <div className="space-y-2 mb-2">
                  {payers.map((payer, idx) => (
                    <div key={payer.userId} className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">
                          {payer.name}{payer.userId === currentUser?.id ? ' (You)' : ''}
                        </p>
                      </div>
                      {payers.length > 1 ? (
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={payer.amount}
                          onChange={e => updatePayerAmount(payer.userId, e.target.value)}
                          placeholder="Amount"
                          className="w-24 px-2 py-1.5 bg-white rounded-lg border-2 border-transparent focus:border-violet-400 outline-none text-sm font-bold text-right"
                        />
                      ) : (
                        <span className="text-sm font-bold text-gray-500 pr-1">
                          {expenseTotal > 0 ? `${s(budget.currency)}${expenseTotal.toFixed(2)}` : 'full amount'}
                        </span>
                      )}
                      {payers.length > 1 && (
                        <button onClick={() => removePayer(payer.userId)}
                          className="p-1 text-gray-300 hover:text-rose-400 hover:bg-rose-50 rounded-lg transition-colors flex-shrink-0">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Payer amount validation */}
                {payers.length > 1 && form.amount && (
                  <div className={`text-xs px-1 mb-2 font-medium ${payerMismatch ? 'text-rose-500' : 'text-emerald-600'}`}>
                    {payerMismatch
                      ? `Payer amounts (${s(budget.currency)}${totalPayerAmount.toFixed(2)}) must equal total (${s(budget.currency)}${expenseTotal.toFixed(2)})`
                      : `✓ Amounts match`
                    }
                  </div>
                )}

                {/* Add another payer */}
                {participants.length > 1 && (
                  <div className="mt-1">
                    <p className="text-xs text-gray-400 mb-1.5">+ Add another payer</p>
                    <div className="flex flex-wrap gap-1.5">
                      {participants
                        .filter(p => !payers.find(pp => pp.userId === p.userId))
                        .map(p => (
                          <button key={p.userId} type="button"
                            onClick={() => addPayer({ id: p.userId, name: p.user?.name || 'Unknown' })}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-lg text-xs font-semibold transition-colors border border-violet-200">
                            <Plus className="w-3 h-3" />
                            {p.user?.name}{p.userId === currentUser?.id ? ' (You)' : ''}
                          </button>
                        ))
                      }
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Location (optional)</label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                  placeholder="e.g., Kathmandu, Nepal"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none text-sm transition" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Notes (optional)</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none text-sm resize-none transition" />
            </div>

            {/* Auto-split toggle */}
            {participants.length > 1 && (
              <label className="flex items-center gap-3 bg-violet-50 border border-violet-100 rounded-xl p-3.5 cursor-pointer">
                <div className={`w-10 h-6 rounded-full transition-colors flex-shrink-0 ${form.splitAmongAll ? 'bg-violet-500' : 'bg-gray-200'}`}
                  onClick={() => setForm(f => ({ ...f, splitAmongAll: !f.splitAmongAll }))}>
                  <div className={`w-4 h-4 bg-white rounded-full shadow mt-1 transition-transform ${form.splitAmongAll ? 'translate-x-5' : 'translate-x-1'}`} />
                </div>
                <div>
                  <p className="text-sm font-bold text-violet-800">Split among all {participants.length} participants</p>
                  {form.amount && form.splitAmongAll && (
                    <p className="text-xs text-violet-500">{s(budget.currency)}{(parseFloat(form.amount || 0) / participants.length).toFixed(2)} per person</p>
                  )}
                </div>
              </label>
            )}
          </div>

          <div className="flex gap-3 mt-6">
            <button type="button" onClick={onClose}
              className="flex-1 py-3.5 rounded-xl border-2 border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="button" onClick={submit} disabled={loading || payerMismatch}
              className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white text-sm font-bold hover:opacity-90 disabled:opacity-50 transition shadow-lg shadow-violet-200">
              {loading ? 'Saving...' : isEdit ? 'Save Changes' : '+ Add Expense'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Contribution Modal ───────────────────────────────────────────────────────
const ContributionModal = ({ budget, participants, currentUser, onClose, onSave }) => {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ userId: currentUser?.id || '', amount: '', note: '' });
  const selected = participants.find(p => p.userId === form.userId);

  const submit = async () => {
    if (!form.amount || parseFloat(form.amount) <= 0) return toast.error('Enter a valid amount');
    setLoading(true);
    try { await onSave(form); onClose(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-black text-gray-900">Record Contribution</h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl"><X className="w-4 h-4 text-gray-400" /></button>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Who Contributed</label>
              <select value={form.userId} onChange={e => setForm(f => ({ ...f, userId: e.target.value }))}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 outline-none text-sm font-medium cursor-pointer">
                {participants.map(p => (
                  <option key={p.userId} value={p.userId}>
                    {p.user?.name}{p.userId === currentUser?.id ? ' (You)' : ''}
                  </option>
                ))}
              </select>
              {selected?.shareAmount > 0 && (
                <p className="text-xs text-gray-400 mt-1 pl-1">Expected share: {s(budget.currency)}{selected.shareAmount.toLocaleString()}</p>
              )}
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">{s(budget.currency)}</span>
                <input type="number" step="0.01" min="0" value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00"
                  className="w-full pl-9 pr-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none text-sm font-medium transition" />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 block">Note (optional)</label>
              <input value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                placeholder="e.g., Bank transfer"
                className="w-full px-4 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-violet-400 focus:bg-white outline-none text-sm transition" />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition">Cancel</button>
            <button onClick={submit} disabled={loading}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-sm font-bold hover:opacity-90 disabled:opacity-50 transition shadow-lg shadow-emerald-100">
              {loading ? 'Saving...' : 'Record'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Expense Row ──────────────────────────────────────────────────────────────
const ExpenseRow = ({ expense, currency, onDelete, onEdit }) => {
  const [open, setOpen] = useState(false);
  const cat = getCat(expense.category);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 p-4 cursor-pointer" onClick={() => setOpen(!open)}>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ backgroundColor: cat.color + '20' }}>
          {cat.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-900 text-sm truncate">{expense.description}</p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-gray-400">{new Date(expense.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
            {expense.splits?.length > 0 ? (() => {
              // Gather unique payers from splits
              const payerMap = {};
              expense.splits.forEach(split => {
                const pid = split.payerId || split.payer?.id;
                const pname = split.payer?.name;
                if (pid && pname && !payerMap[pid]) payerMap[pid] = pname;
              });
              const payerNames = Object.values(payerMap);
              if (payerNames.length > 0) return (
                <><span className="text-gray-200">·</span>
                <span className="text-xs text-gray-400">paid by {payerNames.join(' & ')}</span></>
              );
              return null;
            })() : expense.user && (
              <><span className="text-gray-200">·</span><span className="text-xs text-gray-400">paid by {expense.user.name}</span></>
            )}
            {expense.splits?.length > 0 && (
              <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-full font-semibold">split {expense.splits.length} ways</span>
            )}
          </div>
        </div>
        <div className="text-right flex-shrink-0 mr-1">
          <p className="font-black text-gray-900">{s(currency)}{expense.amount.toLocaleString()}</p>
          <p className="text-xs font-medium" style={{ color: cat.color }}>{cat.label}</p>
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-300 transition-transform flex-shrink-0 ${open ? 'rotate-180' : ''}`} />
      </div>

      {open && (
        <div className="border-t border-gray-50 px-4 pb-4 pt-3 space-y-3">
          {expense.notes    && <p className="text-sm text-gray-500 bg-gray-50 rounded-xl p-3">{expense.notes}</p>}
          {expense.location && <p className="text-xs text-gray-400 flex items-center gap-1"><MapPin className="w-3 h-3" />{expense.location}</p>}

          {expense.splits?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">How it's split</p>
              <div className="space-y-1.5">
                {expense.splits.map(split => (
                  <div key={split.id} className="flex items-center justify-between bg-gray-50 rounded-xl p-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar user={split.user} size="xs" />
                      <span className="text-sm font-medium text-gray-700">{split.user?.name || 'Unknown'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{s(currency)}{split.amount.toFixed(2)}</span>
                      {split.isPaid
                        ? <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold flex items-center gap-0.5"><CheckCircle2 className="w-3 h-3" />Settled</span>
                        : <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full font-semibold flex items-center gap-0.5"><Clock className="w-3 h-3" />Pending</span>
                      }
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button onClick={() => onEdit(expense)} className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl text-xs font-semibold transition-colors">
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </button>
            <button onClick={() => onDelete(expense.id)} className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-semibold transition-colors ml-auto">
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const BudgetDetail = () => {
  const { budgetId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [budget,       setBudget]       = useState(null);
  const [summary,      setSummary]      = useState(null);
  const [expenses,     setExpenses]     = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [activeTab,    setActiveTab]    = useState('overview');
  const [expenseModal, setExpenseModal] = useState(null); // null | 'add' | expense object
  const [contribModal, setContribModal] = useState(false);
  const [search,       setSearch]       = useState('');
  const [filterCat,    setFilterCat]    = useState('ALL');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, sRes, eRes] = await Promise.all([
        getBudgetById(budgetId),
        getBudgetSummary(budgetId),
        getExpenses(budgetId),
      ]);
      setBudget(bRes.data.data.budget);
      setSummary(sRes.data.data);
      setExpenses(eRes.data.data.expenses || []);
    } catch {
      toast.error('Failed to load budget');
      navigate('/budgets');
    } finally { setLoading(false); }
  }, [budgetId]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleAddExpense     = async (form) => { await addExpense(budgetId, form);   toast.success('Expense added!');          loadAll(); };
  const handleEditExpense    = async (form) => { await updateExpense(expenseModal.id, form); toast.success('Expense updated!'); loadAll(); };
  const handleDeleteExpense  = async (id)   => {
    if (!confirm('Delete this expense?')) return;
    try { await deleteExpense(id); toast.success('Deleted'); loadAll(); }
    catch { toast.error('Failed'); }
  };
  const handleAddContrib     = async (form) => { await addContribution(budgetId, form); toast.success('Contribution recorded! 💰'); loadAll(); };
  const handleDeleteContrib  = async (id)   => {
    if (!confirm('Remove this contribution?')) return;
    try { await deleteContribution(id); toast.success('Removed'); loadAll(); }
    catch { toast.error('Failed'); }
  };
  const handleAddParticipant = async (user) => {
    try { await addParticipant(budgetId, user.id); toast.success(`${user.name} added!`); loadAll(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };
  const handleRemoveParticipant = async (userId) => {
    if (!confirm('Remove this participant?')) return;
    try { await removeParticipant(budgetId, userId); toast.success('Removed'); loadAll(); }
    catch { toast.error('Failed'); }
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) return (
    <Layout><div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-violet-500" /></div></Layout>
  );

  // ── Derived ────────────────────────────────────────────────────────────────
  const participants = budget?.participants || [];
  const currency     = budget?.currency || 'USD';
  const spentPct     = summary ? Math.min((summary.totalSpent / summary.totalBudget) * 100, 100) : 0;
  const contribPct   = summary ? Math.min((summary.totalContributed / summary.totalBudget) * 100, 100) : 0;
  const healthColor  = spentPct < 70 ? '#10b981' : spentPct < 90 ? '#f59e0b' : '#ef4444';

  const filteredExpenses = expenses.filter(e => {
    const matchSearch = !search || e.description.toLowerCase().includes(search.toLowerCase());
    const matchCat    = filterCat === 'ALL' || e.category === filterCat;
    return matchSearch && matchCat;
  });

  const chartData = summary?.byCategory
    ? Object.entries(summary.byCategory).map(([key, val]) => ({
        name: getCat(key).emoji + ' ' + getCat(key).label, value: val.total, fill: getCat(key).color
      }))
    : [];

  const dailyData = expenses.reduce((acc, exp) => {
    const day = new Date(exp.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    acc[day] = (acc[day] || 0) + exp.amount;
    return acc;
  }, {});
  const barData = Object.entries(dailyData).slice(-14).map(([date, amount]) => ({ date, amount }));

  const TABS = [
    { id: 'overview',      label: 'Overview',                      icon: BarChart3 },
    { id: 'contributions', label: 'Contributions',                  icon: Wallet },
    { id: 'expenses',      label: `Expenses (${expenses.length})`, icon: Receipt },
    { id: 'settlements',   label: 'Settlements',                    icon: ArrowRightLeft },
    { id: 'participants',  label: 'Participants',                   icon: Users },
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 pb-20">

        {/* ── Header ── */}
        <div className="bg-gradient-to-r from-violet-600 to-purple-700 text-white">
          <div className="max-w-5xl mx-auto px-4 py-5">
            <button onClick={() => navigate('/budgets')}
              className="flex items-center gap-1.5 text-violet-200 text-sm mb-4 hover:text-white transition-colors font-medium">
              <ArrowLeft className="w-4 h-4" /> All Budgets
            </button>
            <div className="flex items-start justify-between mb-5">
              <div>
                <h1 className="text-2xl font-black">{budget.name}</h1>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  {budget.startDate && (
                    <span className="text-violet-200 text-sm flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(budget.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {budget.endDate && ` — ${new Date(budget.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
                    </span>
                  )}
                  <span className="text-violet-200 text-sm flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {participants.length} {participants.length === 1 ? 'person' : 'people'}
                  </span>
                </div>
              </div>
              <button onClick={() => setExpenseModal('add')}
                className="bg-white text-violet-600 px-4 py-2.5 rounded-2xl text-sm font-black flex items-center gap-2 hover:bg-violet-50 transition shadow-lg flex-shrink-0">
                <Plus className="w-4 h-4" /> Add Expense
              </button>
            </div>

            {/* Progress bars */}
            <div className="bg-white/10 rounded-2xl p-4 space-y-3">
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-xs text-violet-200 font-semibold">Spent</span>
                  <span className="text-xs text-white font-bold">{s(currency)}{(summary?.totalSpent||0).toLocaleString()} / {s(currency)}{(summary?.totalBudget||0).toLocaleString()}</span>
                </div>
                <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${spentPct}%`, backgroundColor: healthColor }} />
                </div>
              </div>
              {participants.length > 1 && (
                <div>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-xs text-violet-200 font-semibold">Contributed</span>
                    <span className="text-xs text-white font-bold">{s(currency)}{(summary?.totalContributed||0).toLocaleString()} / {s(currency)}{(summary?.totalBudget||0).toLocaleString()}</span>
                  </div>
                  <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-400 transition-all duration-700" style={{ width: `${contribPct}%` }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="max-w-5xl mx-auto px-4">
            <div className="flex gap-0 overflow-x-auto scrollbar-hide">
              {TABS.map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-4 py-3 text-sm font-bold transition-colors border-b-2 whitespace-nowrap flex-shrink-0 ${activeTab === tab.id ? 'border-white text-white' : 'border-transparent text-violet-300 hover:text-white'}`}>
                  <tab.icon className="w-3.5 h-3.5" />{tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">

          {/* ══ OVERVIEW ══════════════════════════════════════════════════════ */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Budget',  value: `${s(currency)}${(summary?.totalBudget||0).toLocaleString()}`,      icon: Wallet,     color: 'bg-violet-50 text-violet-600' },
                  { label: 'Contributed',   value: `${s(currency)}${(summary?.totalContributed||0).toLocaleString()}`, icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600' },
                  { label: 'Total Spent',   value: `${s(currency)}${(summary?.totalSpent||0).toLocaleString()}`,       icon: Receipt,    color: 'bg-blue-50 text-blue-600' },
                  { label: 'Transactions',  value: summary?.expenseCount || 0,                                          icon: Tag,        color: 'bg-amber-50 text-amber-600' },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className="bg-white rounded-2xl border border-gray-100 p-4">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${color}`}><Icon className="w-5 h-5" /></div>
                    <p className="text-lg font-black text-gray-900 leading-tight">{value}</p>
                    <p className="text-xs text-gray-400 font-medium mt-0.5">{label}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {chartData.length > 0 && (
                  <div className="bg-white rounded-2xl border border-gray-100 p-5">
                    <h3 className="font-black text-gray-900 mb-4">Spending by Category</h3>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={chartData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                          {chartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                        </Pie>
                        <Tooltip formatter={(v) => `${s(currency)}${v.toLocaleString()}`} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-1.5 mt-2">
                      {Object.entries(summary?.byCategory || {}).sort((a, b) => b[1].total - a[1].total).map(([key, val]) => {
                        const cat = getCat(key);
                        return (
                          <div key={key} className="flex items-center gap-2">
                            <span className="text-sm w-5">{cat.emoji}</span>
                            <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${val.percentage}%`, backgroundColor: cat.color }} />
                            </div>
                            <span className="text-xs font-bold text-gray-600 w-16 text-right">{s(currency)}{val.total.toLocaleString()}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {summary?.balances?.length > 0 && (
                  <div className="bg-white rounded-2xl border border-gray-100 p-5">
                    <h3 className="font-black text-gray-900 mb-4">Balance Overview</h3>
                    <div className="space-y-3">
                      {summary.balances.map(({ user, balance, status }) => (
                        <div key={user.id} className="flex items-center gap-3">
                          <Avatar user={user} size="sm" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-800 truncate">{user.name}</p>
                            <p className={`text-xs font-medium ${status === 'owed' ? 'text-emerald-600' : status === 'owes' ? 'text-rose-500' : 'text-gray-400'}`}>
                              {status === 'owed' ? `Gets back ${s(currency)}${balance.toFixed(2)}` : status === 'owes' ? `Owes ${s(currency)}${Math.abs(balance).toFixed(2)}` : 'Settled up ✓'}
                            </p>
                          </div>
                          <span className={`text-sm font-black ${status === 'owed' ? 'text-emerald-600' : status === 'owes' ? 'text-rose-500' : 'text-gray-400'}`}>
                            {status === 'owed' ? '+' : status === 'owes' ? '-' : ''}{s(currency)}{Math.abs(balance).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-black text-gray-900">Recent Expenses</h3>
                  <button onClick={() => setActiveTab('expenses')} className="text-violet-500 text-sm font-semibold hover:text-violet-700">View all →</button>
                </div>
                {expenses.slice(0, 4).length > 0 ? (
                  <div className="space-y-2.5">
                    {expenses.slice(0, 4).map(exp => (
                      <ExpenseRow key={exp.id} expense={exp} currency={currency} onDelete={handleDeleteExpense} onEdit={e => setExpenseModal(e)} />
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
                    <Receipt className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                    <p className="text-gray-400 font-medium mb-3">No expenses yet</p>
                    <button onClick={() => setExpenseModal('add')}
                      className="bg-violet-500 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-violet-600 transition">
                      + Add First Expense
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══ CONTRIBUTIONS ═════════════════════════════════════════════════ */}
          {activeTab === 'contributions' && (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-gray-900">Contributions</h2>
                <button onClick={() => setContribModal(true)}
                  className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:opacity-90 shadow-sm">
                  <Plus className="w-4 h-4" /> Record Payment
                </button>
              </div>

              {/* Per-person table */}
              <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                <div className="grid grid-cols-12 gap-2 px-5 py-3 bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-wide">
                  <span className="col-span-5">Participant</span>
                  <span className="col-span-3 text-right">Expected</span>
                  <span className="col-span-2 text-right">Paid</span>
                  <span className="col-span-2 text-right">Status</span>
                </div>
                {(summary?.contributorsList || []).map(({ user, shareAmount, contributed, remaining, isPaid }) => {
                  const pct = shareAmount > 0 ? Math.min((contributed / shareAmount) * 100, 100) : 0;
                  return (
                    <div key={user.id} className="grid grid-cols-12 gap-2 px-5 py-4 border-b border-gray-50 last:border-0 items-center">
                      <div className="col-span-5 flex items-center gap-2.5">
                        <Avatar user={user} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-800 truncate">{user.name}</p>
                          <div className="w-16 h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                            <div className={`h-full rounded-full ${isPaid ? 'bg-emerald-500' : 'bg-violet-400'}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </div>
                      <p className="col-span-3 text-sm font-bold text-gray-600 text-right">{s(currency)}{shareAmount.toLocaleString()}</p>
                      <p className="col-span-2 text-sm font-black text-gray-900 text-right">{s(currency)}{contributed.toLocaleString()}</p>
                      <div className="col-span-2 flex justify-end">
                        {isPaid
                          ? <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full font-bold">✓ Paid</span>
                          : <span className="text-xs bg-rose-50 text-rose-600 px-2 py-1 rounded-full font-bold">-{s(currency)}{remaining.toFixed(0)}</span>
                        }
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Unpaid warning */}
              {summary?.unpaidMembers?.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                  <p className="text-sm font-bold text-amber-800 flex items-center gap-2 mb-2">
                    <AlertCircle className="w-4 h-4" /> Still outstanding
                  </p>
                  <div className="space-y-2">
                    {summary.unpaidMembers.map(({ user, remaining }) => (
                      <div key={user.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2"><Avatar user={user} size="xs" /><span className="text-sm text-amber-800 font-medium">{user.name}</span></div>
                        <span className="text-sm font-black text-amber-700">owes {s(currency)}{remaining.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* History */}
              {budget?.contributions?.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                  <div className="px-5 py-3 border-b border-gray-100"><h3 className="font-bold text-gray-900 text-sm">Payment History</h3></div>
                  <div className="divide-y divide-gray-50">
                    {budget.contributions.map(c => (
                      <div key={c.id} className="flex items-center gap-3 px-5 py-3">
                        <Avatar user={c.user} size="xs" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800">{c.user?.name}</p>
                          <p className="text-xs text-gray-400">{c.note || 'Contribution'} · {new Date(c.paidAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                        </div>
                        <span className="text-sm font-black text-emerald-600">{s(currency)}{c.amount.toLocaleString()}</span>
                        <button onClick={() => handleDeleteContrib(c.id)} className="p-1.5 text-gray-300 hover:text-rose-400 hover:bg-rose-50 rounded-lg transition-colors">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ══ EXPENSES ══════════════════════════════════════════════════════ */}
          {activeTab === 'expenses' && (
            <>
              <div className="flex gap-3 flex-wrap">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search expenses..."
                    className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm outline-none focus:border-violet-400 transition" />
                </div>
                <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
                  className="px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm font-medium outline-none focus:border-violet-400 cursor-pointer">
                  <option value="ALL">All Categories</option>
                  {CATS.map(c => <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>)}
                </select>
              </div>

              {filteredExpenses.length > 0 ? (
                <div className="space-y-2.5">
                  {filteredExpenses.map(exp => (
                    <ExpenseRow key={exp.id} expense={exp} currency={currency} onDelete={handleDeleteExpense} onEdit={e => setExpenseModal(e)} />
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                  <Search className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400 font-medium">No expenses match your filter</p>
                </div>
              )}

              {barData.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 p-5 mt-4">
                  <h3 className="font-black text-gray-900 mb-4">Daily Spending</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} />
                      <Tooltip formatter={(v) => [`${s(currency)}${v.toLocaleString()}`, 'Spent']} />
                      <Bar dataKey="amount" fill="#8b5cf6" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}

          {/* ══ SETTLEMENTS ═══════════════════════════════════════════════════ */}
          {activeTab === 'settlements' && (
            <>
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h3 className="font-black text-gray-900 mb-1">Who Owes Who</h3>
                <p className="text-sm text-gray-400 mb-5">Minimum transactions to settle all debts</p>
                {summary?.settlements?.length > 0 ? (
                  <div className="space-y-3">
                    {summary.settlements.map((st, i) => (
                      <div key={i} className="flex items-center gap-4 bg-gradient-to-r from-rose-50 to-orange-50 border border-rose-100 rounded-2xl p-4">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <Avatar user={st.fromUser} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-black text-gray-900 truncate">{st.fromUser.name}</p>
                            <p className="text-xs text-rose-500 font-medium">owes</p>
                          </div>
                        </div>
                        <div className="text-center flex-shrink-0 px-2">
                          <p className="text-xl font-black text-gray-900">{s(currency)}{st.amount.toFixed(2)}</p>
                          <ArrowRightLeft className="w-4 h-4 text-gray-400 mx-auto mt-0.5" />
                        </div>
                        <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
                          <div className="text-right min-w-0">
                            <p className="text-sm font-black text-gray-900 truncate">{st.toUser.name}</p>
                            <p className="text-xs text-emerald-600 font-medium">receives</p>
                          </div>
                          <Avatar user={st.toUser} size="sm" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10">
                    <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto mb-3" />
                    <p className="font-black text-gray-900 text-lg">All settled up!</p>
                    <p className="text-sm text-gray-400 mt-1">No outstanding balances</p>
                  </div>
                )}
              </div>

              {summary?.settlements?.length > 0 && (
                <div className="bg-gray-900 rounded-2xl p-5">
                  <h3 className="font-black text-white text-sm mb-3">Settlement Summary</h3>
                  <div className="space-y-2.5">
                    {summary.settlements.map((st, i) => (
                      <div key={i} className="flex items-center gap-3 bg-white/10 rounded-xl p-3">
                        <span className="text-base">💸</span>
                        <p className="text-sm font-semibold text-white">
                          <span className="text-rose-400 font-black">{st.fromUser.name}</span>
                          {' owes '}
                          <span className="text-emerald-400 font-black">{st.toUser.name}</span>
                          {'  '}
                          <span className="text-yellow-300 font-black">{s(currency)}{st.amount.toFixed(2)}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {summary?.balances?.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100"><h3 className="font-black text-gray-900">Individual Balances</h3></div>
                  <div className="divide-y divide-gray-50">
                    {summary.balances.map(({ user, balance, status }) => (
                      <div key={user.id} className="flex items-center gap-4 px-5 py-4">
                        <Avatar user={user} size="sm" />
                        <div className="flex-1">
                          <p className="text-sm font-bold text-gray-900">{user.name}</p>
                          <p className="text-xs text-gray-400">{status === 'owed' ? 'Should receive' : status === 'owes' ? 'Needs to pay' : 'Balanced'}</p>
                        </div>
                        <span className={`text-sm font-black px-3 py-1.5 rounded-xl ${status === 'owed' ? 'bg-emerald-50 text-emerald-700' : status === 'owes' ? 'bg-rose-50 text-rose-700' : 'bg-gray-50 text-gray-500'}`}>
                          {status === 'owed' ? '+' : status === 'owes' ? '-' : ''}{s(currency)}{Math.abs(balance).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ══ PARTICIPANTS ══════════════════════════════════════════════════ */}
          {activeTab === 'participants' && (
            <>
              {budget.userId === currentUser?.id && (
                <div className="bg-white rounded-2xl border border-gray-100 p-5">
                  <h3 className="font-black text-gray-900 mb-3 flex items-center gap-2"><UserPlus className="w-4 h-4 text-violet-500" /> Add Participant</h3>
                  <UserSearchInput onSelect={handleAddParticipant} excludeIds={participants.map(p => p.userId)} />
                </div>
              )}

              <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <h3 className="font-black text-gray-900">Participants ({participants.length})</h3>
                  <span className="text-xs text-gray-400">{s(currency)}{((budget?.totalBudget||0) / Math.max(participants.length, 1)).toFixed(2)} share each</span>
                </div>
                <div className="divide-y divide-gray-50">
                  {participants.map(p => {
                    const contrib = summary?.contributorsList?.find(c => c.user.id === p.userId);
                    const isOwner = p.userId === budget?.userId;
                    return (
                      <div key={p.userId} className="flex items-center gap-4 px-5 py-4">
                        <Avatar user={p.user} size="sm" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-gray-900 truncate">{p.user?.name}</p>
                            {isOwner && <span className="text-[10px] bg-violet-100 text-violet-600 px-1.5 py-0.5 rounded-full font-bold">Owner</span>}
                          </div>
                          <p className="text-xs text-gray-400 truncate">{p.user?.email}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-xs text-gray-400">Contributed</p>
                          <p className="text-sm font-black text-gray-900">{s(currency)}{(contrib?.contributed || 0).toFixed(2)}</p>
                        </div>
                        {!isOwner && budget?.userId === currentUser?.id && (
                          <button onClick={() => handleRemoveParticipant(p.userId)}
                            className="p-2 text-gray-300 hover:text-rose-400 hover:bg-rose-50 rounded-xl transition-colors flex-shrink-0">
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* FAB */}
        <button onClick={() => setExpenseModal('add')}
          className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-violet-300 hover:scale-110 transition-transform z-40">
          <Plus className="w-7 h-7" />
        </button>
      </div>

      {/* Modals */}
      {expenseModal && (
        <ExpenseModal
          budget={budget}
          participants={participants}
          currentUser={currentUser}
          expense={expenseModal === 'add' ? null : expenseModal}
          onClose={() => setExpenseModal(null)}
          onSave={expenseModal === 'add' ? handleAddExpense : handleEditExpense}
        />
      )}
      {contribModal && (
        <ContributionModal
          budget={budget}
          participants={participants}
          currentUser={currentUser}
          onClose={() => setContribModal(false)}
          onSave={handleAddContrib}
        />
      )}

      <style>{`.scrollbar-hide::-webkit-scrollbar{display:none}.scrollbar-hide{-ms-overflow-style:none;scrollbar-width:none}`}</style>
    </Layout>
  );
};

export default BudgetDetail;