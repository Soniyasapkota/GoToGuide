import axios from './axiosConfig';

const BASE = '/api/budgets';

// Budgets
export const createBudget = (data) => axios.post(`${BASE}`, data);
export const getMyBudgets = () => axios.get(`${BASE}/my`);
export const getBudgetById = (id) => axios.get(`${BASE}/${id}`);
export const updateBudget = (id, data) => axios.put(`${BASE}/${id}`, data);
export const deleteBudget = (id) => axios.delete(`${BASE}/${id}`);

// Expenses
export const addExpense = (budgetId, data) => axios.post(`${BASE}/${budgetId}/expenses`, data);
export const getExpenses = (budgetId, params) => axios.get(`${BASE}/${budgetId}/expenses`, { params });
export const updateExpense = (expenseId, data) => axios.put(`${BASE}/expenses/${expenseId}`, data);
export const deleteExpense = (expenseId) => axios.delete(`${BASE}/expenses/${expenseId}`);

// Splitting
export const splitExpense = (expenseId, data) => axios.post(`${BASE}/expenses/${expenseId}/split`, data);
export const markSplitPaid = (splitId) => axios.put(`${BASE}/splits/${splitId}/paid`);

// Analytics
export const getBudgetSummary = (budgetId) => axios.get(`${BASE}/${budgetId}/summary`);
