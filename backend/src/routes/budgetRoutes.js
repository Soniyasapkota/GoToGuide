// src/routes/budgetRoutes.js
const express = require('express');
const router  = express.Router();
const { authenticate } = require('../middleware/auth');
const c = require('../controllers/budgetController');

// ── User search (MUST be before /:budgetId) ──────────────────────────────────
router.get('/users/search', authenticate, c.searchUsers);

// ── Budget CRUD ───────────────────────────────────────────────────────────────
router.post('/',            authenticate, c.createBudget);
router.get('/my',           authenticate, c.getMyBudgets);
router.get('/:budgetId',    authenticate, c.getBudgetById);
router.put('/:budgetId',    authenticate, c.updateBudget);
router.delete('/:budgetId', authenticate, c.deleteBudget);

// ── Participants ──────────────────────────────────────────────────────────────
router.post('/:budgetId/participants',           authenticate, c.addParticipant);
router.delete('/:budgetId/participants/:userId', authenticate, c.removeParticipant);

// ── Contributions ─────────────────────────────────────────────────────────────
router.post('/:budgetId/contributions',              authenticate, c.addContribution);
router.delete('/contributions/:contributionId',      authenticate, c.deleteContribution);

// ── Expenses ──────────────────────────────────────────────────────────────────
router.post('/:budgetId/expenses',   authenticate, c.addExpense);
router.get('/:budgetId/expenses',    authenticate, c.getExpenses);
router.put('/expenses/:expenseId',   authenticate, c.updateExpense);
router.delete('/expenses/:expenseId',authenticate, c.deleteExpense);

// ── Splits ────────────────────────────────────────────────────────────────────
router.post('/expenses/:expenseId/split', authenticate, c.splitExpense);
router.put('/splits/:splitId/paid',       authenticate, c.markSplitPaid);

// ── Summary ───────────────────────────────────────────────────────────────────
router.get('/:budgetId/summary', authenticate, c.getBudgetSummary);

module.exports = router;