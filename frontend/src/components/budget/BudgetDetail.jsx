
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, TrendingUp, DollarSign, Calendar, Trash2, Edit, ArrowLeft } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { getBudgetById, getBudgetSummary, getExpenses, deleteExpense } from '../../config/budgetApi';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const CATEGORY_COLORS = {
  FOOD: '#10b981',
  TRANSPORT: '#3b82f6',
  ACCOMMODATION: '#8b5cf6',
  ACTIVITIES: '#f59e0b',
  SHOPPING: '#ec4899',
  ENTERTAINMENT: '#14b8a6',
  MEDICAL: '#ef4444',
  OTHER: '#6b7280'
};

const ExpenseRow = ({ expense, onDelete, canEdit }) => (
  <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-100 hover:shadow-sm transition">
    <div className="flex-1">
      <div className="flex items-center gap-3 mb-1">
        <div className={`w-3 h-3 rounded-full`} style={{ backgroundColor: CATEGORY_COLORS[expense.category] }} />
        <span className="font-bold text-gray-900">{expense.description}</span>
      </div>
      <div className="flex items-center gap-3 text-xs text-gray-500">
        <span>{new Date(expense.date).toLocaleDateString()}</span>
        {expense.location && <><span>•</span><span>{expense.location}</span></>}
      </div>
    </div>
    <div className="flex items-center gap-4">
      <div className="text-right">
        <p className="text-lg font-black text-gray-900">{expense.currency} {expense.amount.toLocaleString()}</p>
        <span className="text-xs text-gray-500 uppercase">{expense.category}</span>
      </div>
      {canEdit && (
        <button onClick={() => onDelete(expense.id)} className="text-red-500 hover:text-red-600 p-2 hover:bg-red-50 rounded-lg transition">
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  </div>
);

const BudgetDetail = () => {
  const { budgetId } = useParams();
  const navigate = useNavigate();
  const [budget, setBudget] = useState(null);
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAll();
  }, [budgetId]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [budgetRes, summaryRes, expensesRes] = await Promise.all([
        getBudgetById(budgetId),
        getBudgetSummary(budgetId),
        getExpenses(budgetId, {})
      ]);
      setBudget(budgetRes.data.data.budget);
      setSummary(summaryRes.data.data);
      setExpenses(expensesRes.data.data.expenses || []);
    } catch {
      toast.error('Failed to load budget');
      navigate('/budgets');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return;
    try {
      await deleteExpense(id);
      toast.success('Deleted');
      loadAll();
    } catch {
      toast.error('Failed');
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-[#f8f7f5] flex items-center justify-center">
          <div className="w-8 h-8 border-[3px] border-green-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  const percentSpent = summary ? (summary.totalSpent / summary.totalBudget) * 100 : 0;
  const chartData = summary?.byCategory ? Object.entries(summary.byCategory).map(([key, val]) => ({
    name: key,
    value: val.total,
    percentage: val.percentage
  })) : [];

  return (
    <Layout>
      <div className="min-h-screen bg-[#f8f7f5] py-8">
        <div className="max-w-5xl mx-auto px-4">
          <button onClick={() => navigate('/budgets')} className="flex items-center gap-2 text-gray-500 text-sm mb-6 hover:text-gray-800">
            <ArrowLeft className="w-4 h-4" />Back to Budgets
          </button>

          {/* Header */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-black text-gray-900 mb-2">{budget.name}</h1>
                {budget.startDate && (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(budget.startDate).toLocaleDateString()} - {new Date(budget.endDate).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
              <button onClick={() => navigate(`/budgets/${budgetId}/add-expense`)} className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:opacity-90">
                <Plus className="w-4 h-4" />Add Expense
              </button>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-black text-gray-900">
                  {summary?.currency} {summary?.totalSpent.toLocaleString() || 0}
                </span>
                <span className="text-sm text-gray-500">
                  of {summary?.currency} {summary?.totalBudget.toLocaleString() || 0}
                </span>
              </div>
              <div className="w-full h-4 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all ${
                    percentSpent < 70 ? 'bg-green-500' : 
                    percentSpent < 90 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.min(percentSpent, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className={`font-semibold ${
                  percentSpent < 70 ? 'text-green-600' : 
                  percentSpent < 90 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {percentSpent.toFixed(1)}% spent
                </span>
                <span className="text-gray-600 font-semibold">
                  {summary?.currency} {summary?.remaining.toLocaleString() || 0} remaining
                </span>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-4 mt-6">
              <div className="bg-blue-50 rounded-xl p-4 text-center">
                <p className="text-2xl font-black text-blue-600">{summary?.expenseCount || 0}</p>
                <p className="text-xs text-blue-700 font-semibold mt-1">Expenses</p>
              </div>
              <div className="bg-purple-50 rounded-xl p-4 text-center">
                <p className="text-2xl font-black text-purple-600">{summary?.topCategory || '-'}</p>
                <p className="text-xs text-purple-700 font-semibold mt-1">Top Category</p>
              </div>
              <div className="bg-orange-50 rounded-xl p-4 text-center">
                <p className="text-2xl font-black text-orange-600">
                  {summary?.currency} {summary?.dailyAverage?.toFixed(0) || 0}
                </p>
                <p className="text-xs text-orange-700 font-semibold mt-1">Daily Avg</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Spending Breakdown</h2>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ percentage }) => `${percentage.toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${summary.currency} ${value.toLocaleString()}`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-64 text-gray-400">
                  No expenses yet
                </div>
              )}
            </div>

            {/* Splitting Info */}
            {(summary?.splitting.iOwe > 0 || summary?.splitting.othersOweMe > 0) && (
              <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Group Expenses</h2>
                <div className="space-y-4">
                  {summary.splitting.iOwe > 0 && (
                    <div className="bg-red-50 rounded-xl p-4">
                      <p className="text-sm text-red-700 font-semibold mb-1">You Owe</p>
                      <p className="text-3xl font-black text-red-600">
                        {summary.currency} {summary.splitting.iOwe.toLocaleString()}
                      </p>
                    </div>
                  )}
                  {summary.splitting.othersOweMe > 0 && (
                    <div className="bg-green-50 rounded-xl p-4">
                      <p className="text-sm text-green-700 font-semibold mb-1">Others Owe You</p>
                      <p className="text-3xl font-black text-green-600">
                        {summary.currency} {summary.splitting.othersOweMe.toLocaleString()}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Expenses List */}
          <div className="mt-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">All Expenses</h2>
            {expenses.length > 0 ? (
              <div className="space-y-3">
                {expenses.map(exp => (
                  <ExpenseRow key={exp.id} expense={exp} onDelete={handleDelete} canEdit={true} />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <DollarSign className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-400 mb-4">No expenses yet</p>
                <button onClick={() => navigate(`/budgets/${budgetId}/add-expense`)} className="bg-green-500 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-green-600">
                  Add First Expense
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default BudgetDetail;
