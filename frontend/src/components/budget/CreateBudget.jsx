
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, DollarSign } from 'lucide-react';
import { createBudget } from '../../config/budgetApi';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const CreateBudget = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    totalBudget: '',
    currency: 'USD',
    startDate: '',
    endDate: '',
    notes: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!form.name || !form.totalBudget) {
      toast.error('Name and budget amount are required');
      return;
    }

    setLoading(true);
    try {
      const res = await createBudget({
        ...form,
        totalBudget: parseFloat(form.totalBudget)
      });
      toast.success('Budget created successfully!');
      navigate(`/budgets/${res.data.data.budget.id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create budget');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-[#f8f7f5] py-8">
        <div className="max-w-2xl mx-auto px-4">
          <button 
            onClick={() => navigate('/budgets')} 
            className="flex items-center gap-2 text-gray-500 text-sm mb-6 hover:text-gray-800"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Budgets
          </button>

          <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-gray-900">Create Budget</h1>
                <p className="text-sm text-gray-500">Track your travel expenses</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Budget Name */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Budget Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g., Europe Trip 2024"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition"
                  required
                />
              </div>

              {/* Total Budget & Currency */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Total Budget *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.totalBudget}
                    onChange={(e) => setForm(f => ({ ...f, totalBudget: e.target.value }))}
                    placeholder="0.00"
                    className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Currency
                  </label>
                  <select
                    value={form.currency}
                    onChange={(e) => setForm(f => ({ ...f, currency: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition"
                  >
                    <option value="USD">USD $</option>
                    <option value="EUR">EUR €</option>
                    <option value="GBP">GBP £</option>
                    <option value="JPY">JPY ¥</option>
                    <option value="INR">INR ₹</option>
                    <option value="NPR">NPR रू</option>
                  </select>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm(f => ({ ...f, startDate: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm(f => ({ ...f, endDate: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Notes
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Any notes about this budget..."
                  rows={4}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition resize-none"
                />
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white py-3.5 rounded-xl font-bold hover:opacity-90 disabled:opacity-50 transition-all"
              >
                {loading ? 'Creating...' : 'Create Budget'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default CreateBudget;

