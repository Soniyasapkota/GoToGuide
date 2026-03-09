
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, DollarSign, TrendingUp, Loader } from 'lucide-react';
import { getMyBudgets } from '../../config/budgetApi';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const BudgetCard = ({ budget, onClick }) => {
  const totalExpenses = budget._count?.expenses || 0;
  const spent = budget.totalSpent || 0;
  const percentSpent = budget.totalBudget > 0 ? (spent / budget.totalBudget) * 100 : 0;
  
  return (
    <button
      onClick={onClick}
      className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-lg transition-all text-left w-full"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="font-bold text-gray-900 text-lg mb-1 line-clamp-1">{budget.name}</h3>
          {budget.journal && (
            <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full inline-block">
              Linked to Journal
            </span>
          )}
        </div>
        <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl flex items-center justify-center flex-shrink-0 ml-3">
          <DollarSign className="w-6 h-6 text-green-600" />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-gray-900">{budget.currency} {budget.totalBudget.toLocaleString()}</span>
          <span className="text-sm text-gray-400">total budget</span>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all ${
                percentSpent < 70 ? 'bg-green-500' : 
                percentSpent < 90 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${Math.min(percentSpent, 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {percentSpent.toFixed(0)}% spent
          </p>
        </div>
        
        <div className="flex items-center gap-4 text-sm text-gray-500 pt-2">
          <span>{totalExpenses} expenses</span>
          {budget.startDate && (
            <>
              <span>•</span>
              <span>
                {new Date(budget.startDate).toLocaleDateString()}
              </span>
            </>
          )}
        </div>
      </div>
    </button>
  );
};

const BudgetDashboard = () => {
  const navigate = useNavigate();
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBudgets();
  }, []);

  const loadBudgets = async () => {
    setLoading(true);
    try {
      const res = await getMyBudgets();
      setBudgets(res.data.data.budgets || []);
    } catch (error) {
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-[#f8f7f5] py-8">
        <div className="max-w-6xl mx-auto px-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-black text-gray-900 mb-1">Budget Tracker</h1>
              <p className="text-gray-400 text-sm">Manage your travel expenses</p>
            </div>
            <button
              onClick={() => navigate('/budgets/create')}
              className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 hover:opacity-90 shadow-sm transition-all"
            >
              <Plus className="w-5 h-5" />
              Create Budget
            </button>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader className="w-8 h-8 animate-spin text-green-500" />
            </div>
          ) : budgets.length === 0 ? (
            /* Empty State */
            <div className="bg-white rounded-2xl border border-gray-100 p-20 text-center">
              <div className="w-20 h-20 bg-green-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <DollarSign className="w-10 h-10 text-green-500" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No budgets yet</h3>
              <p className="text-gray-400 mb-6">Start tracking your travel expenses</p>
              <button
                onClick={() => navigate('/budgets/create')}
                className="bg-green-500 hover:bg-green-600 text-white px-8 py-3 rounded-xl font-bold transition-colors"
              >
                Create Your First Budget
              </button>
            </div>
          ) : (
            /* Budget Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {budgets.map(budget => (
                <BudgetCard
                  key={budget.id}
                  budget={budget}
                  onClick={() => navigate(`/budgets/${budget.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default BudgetDashboard;

