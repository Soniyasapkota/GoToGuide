
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { addExpense } from '../../config/budgetApi';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const AddExpense = () => {
  const { budgetId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    category: 'FOOD',
    amount: '',
    currency: 'USD',
    description: '',
    date: new Date().toISOString().split('T')[0],
    location: '',
    receiptUrl: '',
    notes: ''
  });

  const handleReceipt = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setForm(f => ({ ...f, receiptUrl: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.amount || !form.description) {
      toast.error('Amount and description are required');
      return;
    }

    setLoading(true);
    try {
      await addExpense(budgetId, {
        ...form,
        amount: parseFloat(form.amount)
      });
      toast.success('Expense added!');
      navigate(`/budgets/${budgetId}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-[#f8f7f5] py-8">
        <div className="max-w-2xl mx-auto px-4">
          <button 
            onClick={() => navigate(`/budgets/${budgetId}`)} 
            className="flex items-center gap-2 text-gray-500 text-sm mb-6 hover:text-gray-800"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Budget
          </button>

          <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
            <h1 className="text-2xl font-black text-gray-900 mb-6">Add Expense</h1>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Category & Date */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition"
                  >
                    <option value="FOOD">🍔 Food</option>
                    <option value="TRANSPORT">🚗 Transport</option>
                    <option value="ACCOMMODATION">🏨 Accommodation</option>
                    <option value="ACTIVITIES">🎯 Activities</option>
                    <option value="SHOPPING">🛍️ Shopping</option>
                    <option value="ENTERTAINMENT">🎭 Entertainment</option>
                    <option value="MEDICAL">💊 Medical</option>
                    <option value="OTHER">📌 Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Description *
                </label>
                <input
                  value={form.description}
                  onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="e.g., Lunch at Restaurant"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition"
                  required
                />
              </div>

              {/* Amount & Currency */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Amount *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm(f => ({ ...f, amount: e.target.value }))}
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

              {/* Location */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Location
                </label>
                <input
                  value={form.location}
                  onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))}
                  placeholder="e.g., Paris, France"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Notes
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Any additional notes..."
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl outline-none border-2 border-transparent focus:border-green-400 transition resize-none"
                />
              </div>

              {/* Receipt */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Receipt
                </label>
                {form.receiptUrl ? (
                  <div className="relative rounded-xl overflow-hidden border-2 border-gray-200">
                    <img 
                      src={form.receiptUrl} 
                      alt="Receipt" 
                      className="w-full max-h-48 object-contain bg-gray-50"
                    />
                    <button
                      type="button"
                      onClick={() => setForm(f => ({ ...f, receiptUrl: '' }))}
                      className="absolute top-2 right-2 bg-black/60 text-white p-2 rounded-full hover:bg-black/80"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center p-6 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl hover:border-green-400 cursor-pointer transition">
                    <Upload className="w-5 h-5 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-500">Upload receipt image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleReceipt}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white py-3.5 rounded-xl font-bold hover:opacity-90 disabled:opacity-50 transition-all"
              >
                {loading ? 'Adding...' : 'Add Expense'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AddExpense;

