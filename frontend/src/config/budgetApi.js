// src/config/budgetApi.js
import axios from './axiosConfig';
const B = '/api/budgets';

// ── Budgets ───────────────────────────────────────────────────────────────────
export const createBudget  = (data)     => axios.post(B, data);
export const getMyBudgets  = ()         => axios.get(`${B}/my`);
export const getBudgetById = (id)       => axios.get(`${B}/${id}`);
export const updateBudget  = (id, data) => axios.put(`${B}/${id}`, data);
export const deleteBudget  = (id)       => axios.delete(`${B}/${id}`);

// ── Participants ──────────────────────────────────────────────────────────────
export const addParticipant    = (budgetId, userId) => axios.post(`${B}/${budgetId}/participants`, { userId });
export const removeParticipant = (budgetId, userId) => axios.delete(`${B}/${budgetId}/participants/${userId}`);

// ── Contributions ─────────────────────────────────────────────────────────────
export const addContribution    = (budgetId, data) => axios.post(`${B}/${budgetId}/contributions`, data);
export const deleteContribution = (id)             => axios.delete(`${B}/contributions/${id}`);

// ── Expenses ──────────────────────────────────────────────────────────────────
export const addExpense    = (budgetId, data)   => axios.post(`${B}/${budgetId}/expenses`, data);
export const getExpenses   = (budgetId, params) => axios.get(`${B}/${budgetId}/expenses`, { params });
export const updateExpense = (id, data)         => axios.put(`${B}/expenses/${id}`, data);
export const deleteExpense = (id)               => axios.delete(`${B}/expenses/${id}`);

// ── Splits ────────────────────────────────────────────────────────────────────
export const splitExpense  = (expenseId, data) => axios.post(`${B}/expenses/${expenseId}/split`, data);
export const markSplitPaid = (splitId)         => axios.put(`${B}/splits/${splitId}/paid`);

// ── Summary ───────────────────────────────────────────────────────────────────
export const getBudgetSummary = (id) => axios.get(`${B}/${id}/summary`);

// ── User search ───────────────────────────────────────────────────────────────
export const searchUsersForSplit = (q) => axios.get(`${B}/users/search?q=${encodeURIComponent(q)}`);