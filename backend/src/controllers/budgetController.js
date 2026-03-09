// src/controllers/budgetController.js
const { prisma } = require('../config/database');

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET CRUD
// ═══════════════════════════════════════════════════════════════════════════

exports.createBudget = async (req, res) => {
  try {
    const {
      name,
      totalBudget,
      currency = 'USD',
      startDate,
      endDate,
      notes,
      journalId
    } = req.body;

    if (!name || totalBudget === undefined) {
      return res.status(400).json({
        status: 'error',
        message: 'Name and total budget are required'
      });
    }

    const budget = await prisma.budgetTracker.create({
      data: {
        userId: req.user.id,
        name,
        totalBudget: parseFloat(totalBudget),
        currency,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        notes,
        journalId
      }
    });

    res.status(201).json({
      status: 'success',
      data: { budget }
    });
  } catch (error) {
    console.error('Create budget error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

exports.getMyBudgets = async (req, res) => {
  try {
    const budgets = await prisma.budgetTracker.findMany({
      where: { userId: req.user.id },
      include: {
        _count: {
          select: { expenses: true }
        },
        journal: {
          select: {
            id: true,
            title: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { budgets }
    });
  } catch (error) {
    console.error('Get budgets error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

exports.getBudgetById = async (req, res) => {
  try {
    const { budgetId } = req.params;

    const budget = await prisma.budgetTracker.findUnique({
      where: { id: budgetId },
      include: {
        expenses: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            },
            splits: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    profileImage: true
                  }
                }
              }
            }
          },
          orderBy: { date: 'desc' }
        },
        journal: {
          select: {
            id: true,
            title: true
          }
        },
        tripGroup: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!budget) {
      return res.status(404).json({
        status: 'error',
        message: 'Budget not found'
      });
    }

    // Check access
    if (budget.userId !== req.user.id) {
      // Check if user is in linked trip group
      if (budget.tripGroup) {
        const membership = await prisma.groupMember.findUnique({
          where: {
            groupId_userId: {
              groupId: budget.tripGroup.id,
              userId: req.user.id
            }
          }
        });
        if (!membership || membership.status !== 'APPROVED') {
          return res.status(403).json({
            status: 'error',
            message: 'Access denied'
          });
        }
      } else {
        return res.status(403).json({
          status: 'error',
          message: 'Access denied'
        });
      }
    }

    res.json({
      status: 'success',
      data: { budget }
    });
  } catch (error) {
    console.error('Get budget error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

exports.updateBudget = async (req, res) => {
  try {
    const { budgetId } = req.params;
    const updates = req.body;

    const budget = await prisma.budgetTracker.findUnique({
      where: { id: budgetId },
      select: { userId: true }
    });

    if (!budget || budget.userId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized'
      });
    }

    const allowedFields = ['name', 'totalBudget', 'currency', 'startDate', 'endDate', 'notes'];
    const updateData = {};

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        updateData[field] = updates[field];
      }
    }

    if (updateData.totalBudget) updateData.totalBudget = parseFloat(updateData.totalBudget);
    if (updateData.startDate) updateData.startDate = new Date(updateData.startDate);
    if (updateData.endDate) updateData.endDate = new Date(updateData.endDate);

    const updatedBudget = await prisma.budgetTracker.update({
      where: { id: budgetId },
      data: updateData
    });

    res.json({
      status: 'success',
      data: { budget: updatedBudget }
    });
  } catch (error) {
    console.error('Update budget error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

exports.deleteBudget = async (req, res) => {
  try {
    const { budgetId } = req.params;

    const budget = await prisma.budgetTracker.findUnique({
      where: { id: budgetId },
      select: { userId: true }
    });

    if (!budget || budget.userId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized'
      });
    }

    await prisma.budgetTracker.delete({
      where: { id: budgetId }
    });

    res.json({
      status: 'success',
      message: 'Budget deleted'
    });
  } catch (error) {
    console.error('Delete budget error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

// ═══════════════════════════════════════════════════════════════════════════
// EXPENSES
// ═══════════════════════════════════════════════════════════════════════════

exports.addExpense = async (req, res) => {
  try {
    const { budgetId } = req.params;
    const {
      category,
      amount,
      currency,
      description,
      date,
      location,
      latitude,
      longitude,
      receiptUrl,
      notes,
      paidBy,
      isGroupExpense = false
    } = req.body;

    if (!category || amount === undefined || !description) {
      return res.status(400).json({
        status: 'error',
        message: 'Category, amount, and description are required'
      });
    }

    // Check access
    const budget = await prisma.budgetTracker.findUnique({
      where: { id: budgetId },
      select: { userId: true, currency: true }
    });

    if (!budget || budget.userId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized'
      });
    }

    const expense = await prisma.expense.create({
      data: {
        budgetId,
        userId: req.user.id,
        category,
        amount: parseFloat(amount),
        currency: currency || budget.currency,
        description,
        date: new Date(date || Date.now()),
        location,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        receiptUrl,
        notes,
        paidBy: paidBy || req.user.id,
        isGroupExpense
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });

    res.status(201).json({
      status: 'success',
      data: { expense }
    });
  } catch (error) {
    console.error('Add expense error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

exports.getExpenses = async (req, res) => {
  try {
    const { budgetId } = req.params;
    const { category, startDate, endDate } = req.query;

    const where = { budgetId };

    if (category) {
      where.category = category;
    }

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },
        splits: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            }
          }
        }
      },
      orderBy: { date: 'desc' }
    });

    res.json({
      status: 'success',
      data: { expenses }
    });
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

exports.updateExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const updates = req.body;

    const expense = await prisma.expense.findUnique({
      where: { id: expenseId },
      select: { userId: true }
    });

    if (!expense || expense.userId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized'
      });
    }

    const allowedFields = ['category', 'amount', 'currency', 'description', 'date', 'location', 'latitude', 'longitude', 'receiptUrl', 'notes'];
    const updateData = {};

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        updateData[field] = updates[field];
      }
    }

    if (updateData.amount) updateData.amount = parseFloat(updateData.amount);
    if (updateData.date) updateData.date = new Date(updateData.date);
    if (updateData.latitude) updateData.latitude = parseFloat(updateData.latitude);
    if (updateData.longitude) updateData.longitude = parseFloat(updateData.longitude);

    const updatedExpense = await prisma.expense.update({
      where: { id: expenseId },
      data: updateData
    });

    res.json({
      status: 'success',
      data: { expense: updatedExpense }
    });
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

exports.deleteExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;

    const expense = await prisma.expense.findUnique({
      where: { id: expenseId },
      select: { userId: true }
    });

    if (!expense || expense.userId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized'
      });
    }

    await prisma.expense.delete({
      where: { id: expenseId }
    });

    res.json({
      status: 'success',
      message: 'Expense deleted'
    });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

// ═══════════════════════════════════════════════════════════════════════════
// EXPENSE SPLITTING
// ═══════════════════════════════════════════════════════════════════════════

exports.splitExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const { splits } = req.body; // [{ userId, amount }]

    if (!splits || !Array.isArray(splits) || splits.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Splits array is required'
      });
    }

    const expense = await prisma.expense.findUnique({
      where: { id: expenseId },
      select: { userId: true, amount: true }
    });

    if (!expense || expense.userId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized'
      });
    }

    // Validate split amounts
    const totalSplit = splits.reduce((sum, s) => sum + parseFloat(s.amount), 0);
    if (Math.abs(totalSplit - expense.amount) > 0.01) {
      return res.status(400).json({
        status: 'error',
        message: 'Split amounts must equal expense total'
      });
    }

    // Delete existing splits
    await prisma.expenseSplit.deleteMany({
      where: { expenseId }
    });

    // Create new splits
    const createdSplits = await Promise.all(
      splits.map(split =>
        prisma.expenseSplit.create({
          data: {
            expenseId,
            userId: split.userId,
            amount: parseFloat(split.amount),
            isPaid: split.userId === expense.userId // Auto-mark paid if it's the payer
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            }
          }
        })
      )
    );

    // Mark expense as group expense
    await prisma.expense.update({
      where: { id: expenseId },
      data: { isGroupExpense: true }
    });

    res.status(201).json({
      status: 'success',
      data: { splits: createdSplits }
    });
  } catch (error) {
    console.error('Split expense error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

exports.markSplitPaid = async (req, res) => {
  try {
    const { splitId } = req.params;

    const split = await prisma.expenseSplit.findUnique({
      where: { id: splitId },
      include: {
        expense: {
          select: {
            userId: true,
            paidBy: true
          }
        }
      }
    });

    if (!split) {
      return res.status(404).json({
        status: 'error',
        message: 'Split not found'
      });
    }

    // Only payer or the person who owes can mark as paid
    const canMark = split.userId === req.user.id || split.expense.paidBy === req.user.id;

    if (!canMark) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized'
      });
    }

    const updatedSplit = await prisma.expenseSplit.update({
      where: { id: splitId },
      data: {
        isPaid: true,
        paidAt: new Date()
      }
    });

    res.json({
      status: 'success',
      data: { split: updatedSplit }
    });
  } catch (error) {
    console.error('Mark split paid error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET SUMMARY & ANALYTICS
// ═══════════════════════════════════════════════════════════════════════════

exports.getBudgetSummary = async (req, res) => {
  try {
    const { budgetId } = req.params;

    const budget = await prisma.budgetTracker.findUnique({
      where: { id: budgetId },
      include: {
        expenses: true
      }
    });

    if (!budget) {
      return res.status(404).json({
        status: 'error',
        message: 'Budget not found'
      });
    }

    // Calculate totals
    const totalSpent = budget.expenses.reduce((sum, e) => sum + e.amount, 0);
    const remaining = budget.totalBudget - totalSpent;
    const percentSpent = budget.totalBudget > 0 ? (totalSpent / budget.totalBudget) * 100 : 0;

    // Group by category
    const byCategory = {};
    budget.expenses.forEach(e => {
      if (!byCategory[e.category]) {
        byCategory[e.category] = {
          total: 0,
          count: 0,
          percentage: 0
        };
      }
      byCategory[e.category].total += e.amount;
      byCategory[e.category].count += 1;
    });

    // Calculate percentages
    Object.keys(byCategory).forEach(cat => {
      byCategory[cat].percentage = totalSpent > 0 
        ? (byCategory[cat].total / totalSpent) * 100 
        : 0;
    });

    // Find top category
    const topCategory = Object.entries(byCategory)
      .sort((a, b) => b[1].total - a[1].total)[0]?.[0] || null;

    // Calculate daily average
    let dailyAverage = 0;
    if (budget.startDate && budget.endDate) {
      const days = Math.ceil((new Date(budget.endDate) - new Date(budget.startDate)) / (1000 * 60 * 60 * 24));
      dailyAverage = days > 0 ? totalSpent / days : 0;
    }

    // Get owing/owed amounts (for group budgets)
    const myExpenseSplits = await prisma.expenseSplit.findMany({
      where: {
        expense: { budgetId },
        userId: req.user.id,
        isPaid: false
      },
      select: {
        amount: true,
        expense: {
          select: {
            paidBy: true,
            user: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    const iOwe = myExpenseSplits.reduce((sum, s) => sum + s.amount, 0);

    const owedToMe = await prisma.expenseSplit.findMany({
      where: {
        expense: {
          budgetId,
          paidBy: req.user.id
        },
        userId: { not: req.user.id },
        isPaid: false
      }
    });

    const othersOweMe = owedToMe.reduce((sum, s) => sum + s.amount, 0);

    res.json({
      status: 'success',
      data: {
        totalBudget: budget.totalBudget,
        totalSpent,
        remaining,
        percentSpent,
        byCategory,
        topCategory,
        dailyAverage,
        expenseCount: budget.expenses.length,
        currency: budget.currency,
        splitting: {
          iOwe,
          othersOweMe
        }
      }
    });
  } catch (error) {
    console.error('Get budget summary error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};