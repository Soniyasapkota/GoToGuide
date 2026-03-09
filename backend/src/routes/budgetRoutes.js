const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const c = require('../controllers/budgetController');

// Budget CRUD
router.post('/', authenticate, c.createBudget);
router.get('/my', authenticate, c.getMyBudgets);
router.get('/:budgetId', authenticate, c.getBudgetById);
router.put('/:budgetId', authenticate, c.updateBudget);
router.delete('/:budgetId', authenticate, c.deleteBudget);

// Expenses
router.post('/:budgetId/expenses', authenticate, c.addExpense);
router.get('/:budgetId/expenses', authenticate, c.getExpenses);
router.put('/expenses/:expenseId', authenticate, c.updateExpense);
router.delete('/expenses/:expenseId', authenticate, c.deleteExpense);

// Splitting
router.post('/expenses/:expenseId/split', authenticate, c.splitExpense);
router.put('/splits/:splitId/paid', authenticate, c.markSplitPaid);

// Analytics
router.get('/:budgetId/summary', authenticate, c.getBudgetSummary);

module.exports = router;