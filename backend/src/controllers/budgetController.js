// src/controllers/budgetController.js
const { prisma } = require('../config/database');

// ─── Settlement algorithm ────────────────────────────────────────────────────
function calculateSettlements(expenses, participants) {
  const net = {};
  participants.forEach(p => { net[p.userId] = 0; });

  expenses.forEach(exp => {
    if (!exp.splits || exp.splits.length === 0) return;
    exp.splits.forEach(split => {
      if (split.isPaid) return;
      if (net[split.debtorId] !== undefined) net[split.debtorId] -= split.amount;
      if (net[split.payerId]  !== undefined) net[split.payerId]  += split.amount;
    });
  });

  const creditors = [];
  const debtors   = [];
  Object.entries(net).forEach(([userId, balance]) => {
    if (balance >  0.01) creditors.push({ userId, amount:  balance });
    if (balance < -0.01) debtors.push({ userId, amount: -balance });
  });
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let ci = 0, di = 0;
  while (ci < creditors.length && di < debtors.length) {
    const credit = creditors[ci];
    const debt   = debtors[di];
    const amount = Math.min(credit.amount, debt.amount);
    if (amount > 0.01) {
      settlements.push({ fromUserId: debt.userId, toUserId: credit.userId, amount: parseFloat(amount.toFixed(2)) });
    }
    credit.amount -= amount;
    debt.amount   -= amount;
    if (credit.amount < 0.01) ci++;
    if (debt.amount   < 0.01) di++;
  }
  return { net, settlements };
}

// ─── BUDGET CRUD ─────────────────────────────────────────────────────────────

exports.createBudget = async (req, res) => {
  try {
    const {
      name, totalBudget, currency = 'USD',
      startDate, endDate, notes,
      isGroup = false,
      participantIds = [],
      contributions = []
    } = req.body;

    if (!name || totalBudget === undefined)
      return res.status(400).json({ status: 'error', message: 'Name and total budget are required' });

    const allIds     = [...new Set([req.user.id, ...participantIds])];
    const shareAmount = parseFloat((parseFloat(totalBudget) / allIds.length).toFixed(2));

    const budget = await prisma.budgetTracker.create({
      data: {
        userId: req.user.id,
        name,
        totalBudget: parseFloat(totalBudget),
        currency,
        startDate: startDate ? new Date(startDate) : null,
        endDate:   endDate   ? new Date(endDate)   : null,
        notes,
        isGroup,
        participants: {
          create: allIds.map(uid => ({ userId: uid, shareAmount }))
        },
        ...(contributions.length > 0 && {
          contributions: {
            create: contributions
              .filter(c => parseFloat(c.amount) > 0)
              .map(c => ({ userId: c.userId, amount: parseFloat(c.amount), note: c.note || 'Initial contribution' }))
          }
        })
      },
      include: {
        participants:  { include: { user: { select: { id: true, name: true, email: true, profileImage: true } } } },
        contributions: { include: { user: { select: { id: true, name: true, profileImage: true } } } }
      }
    });

    res.status(201).json({ status: 'success', data: { budget } });
  } catch (error) {
    console.error('createBudget:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getMyBudgets = async (req, res) => {
  try {
    const budgets = await prisma.budgetTracker.findMany({
      where: { OR: [{ userId: req.user.id }, { participants: { some: { userId: req.user.id } } }] },
      include: {
        _count:       { select: { expenses: true } },
        journal:      { select: { id: true, title: true } },
        participants: { include: { user: { select: { id: true, name: true, profileImage: true } } } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const budgetsWithTotals = await Promise.all(budgets.map(async b => {
      const [expAgg, contAgg] = await Promise.all([
        prisma.expense.aggregate({ where: { budgetId: b.id }, _sum: { amount: true } }),
        prisma.budgetContribution.aggregate({ where: { budgetId: b.id }, _sum: { amount: true } })
      ]);
      return { ...b, totalSpent: expAgg._sum.amount || 0, totalContributed: contAgg._sum.amount || 0 };
    }));

    res.json({ status: 'success', data: { budgets: budgetsWithTotals } });
  } catch (error) {
    console.error('getMyBudgets:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getBudgetById = async (req, res) => {
  try {
    const { budgetId } = req.params;

    const budget = await prisma.budgetTracker.findUnique({
      where: { id: budgetId },
      include: {
        participants:  { include: { user: { select: { id: true, name: true, email: true, profileImage: true } } } },
        contributions: { include: { user: { select: { id: true, name: true, profileImage: true } } }, orderBy: { paidAt: 'desc' } },
        expenses: {
          include: {
            user:   { select: { id: true, name: true, profileImage: true } },
            splits: {
              include: {
                payer:  { select: { id: true, name: true, profileImage: true } },
                debtor: { select: { id: true, name: true, profileImage: true } }
              }
            }
          },
          orderBy: { date: 'desc' }
        },
        journal: { select: { id: true, title: true } }
      }
    });

    if (!budget)
      return res.status(404).json({ status: 'error', message: 'Budget not found' });

    const isParticipant = budget.participants.some(p => p.userId === req.user.id);
    if (budget.userId !== req.user.id && !isParticipant)
      return res.status(403).json({ status: 'error', message: 'Access denied' });

    const normalized = {
      ...budget,
      expenses: budget.expenses.map(exp => ({
        ...exp,
        splits: exp.splits.map(s => ({ ...s, user: s.debtor }))
      }))
    };

    res.json({ status: 'success', data: { budget: normalized } });
  } catch (error) {
    console.error('getBudgetById:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.updateBudget = async (req, res) => {
  try {
    const { budgetId } = req.params;
    const budget = await prisma.budgetTracker.findUnique({ where: { id: budgetId }, select: { userId: true } });
    if (!budget || budget.userId !== req.user.id)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });

    const allowed = ['name', 'totalBudget', 'currency', 'startDate', 'endDate', 'notes'];
    const data = {};
    for (const f of allowed) if (req.body[f] !== undefined) data[f] = req.body[f];
    if (data.totalBudget) data.totalBudget = parseFloat(data.totalBudget);
    if (data.startDate)   data.startDate   = new Date(data.startDate);
    if (data.endDate)     data.endDate     = new Date(data.endDate);

    const updated = await prisma.budgetTracker.update({ where: { id: budgetId }, data });
    res.json({ status: 'success', data: { budget: updated } });
  } catch (error) {
    console.error('updateBudget:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deleteBudget = async (req, res) => {
  try {
    const { budgetId } = req.params;
    const budget = await prisma.budgetTracker.findUnique({ where: { id: budgetId }, select: { userId: true } });
    if (!budget || budget.userId !== req.user.id)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });
    await prisma.budgetTracker.delete({ where: { id: budgetId } });
    res.json({ status: 'success', message: 'Budget deleted' });
  } catch (error) {
    console.error('deleteBudget:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── PARTICIPANTS ─────────────────────────────────────────────────────────────

exports.addParticipant = async (req, res) => {
  try {
    const { budgetId } = req.params;
    const { userId, shareAmount } = req.body;

    const budget = await prisma.budgetTracker.findUnique({ where: { id: budgetId }, include: { participants: true } });
    if (!budget || budget.userId !== req.user.id)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });

    const participant = await prisma.budgetParticipant.create({
      data: {
        budgetId,
        userId,
        shareAmount: shareAmount
          ? parseFloat(shareAmount)
          : parseFloat((budget.totalBudget / (budget.participants.length + 1)).toFixed(2))
      },
      include: { user: { select: { id: true, name: true, email: true, profileImage: true } } }
    });

    res.status(201).json({ status: 'success', data: { participant } });
  } catch (error) {
    if (error.code === 'P2002')
      return res.status(400).json({ status: 'error', message: 'User is already a participant' });
    console.error('addParticipant:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.removeParticipant = async (req, res) => {
  try {
    const { budgetId, userId } = req.params;
    const budget = await prisma.budgetTracker.findUnique({ where: { id: budgetId }, select: { userId: true } });
    if (!budget || budget.userId !== req.user.id)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });
    if (userId === budget.userId)
      return res.status(400).json({ status: 'error', message: 'Cannot remove the budget owner' });
    await prisma.budgetParticipant.deleteMany({ where: { budgetId, userId } });
    res.json({ status: 'success', message: 'Participant removed' });
  } catch (error) {
    console.error('removeParticipant:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── CONTRIBUTIONS ────────────────────────────────────────────────────────────

exports.addContribution = async (req, res) => {
  try {
    const { budgetId } = req.params;
    const { userId, amount, note } = req.body;

    if (!amount || parseFloat(amount) <= 0)
      return res.status(400).json({ status: 'error', message: 'Amount must be greater than 0' });

    const budget = await prisma.budgetTracker.findUnique({ where: { id: budgetId }, include: { participants: true } });
    if (!budget) return res.status(404).json({ status: 'error', message: 'Budget not found' });

    const isParticipant = budget.participants.some(p => p.userId === req.user.id);
    if (budget.userId !== req.user.id && !isParticipant)
      return res.status(403).json({ status: 'error', message: 'Access denied' });

    const contribution = await prisma.budgetContribution.create({
      data: { budgetId, userId: userId || req.user.id, amount: parseFloat(amount), note: note || null },
      include: { user: { select: { id: true, name: true, profileImage: true } } }
    });

    res.status(201).json({ status: 'success', data: { contribution } });
  } catch (error) {
    console.error('addContribution:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deleteContribution = async (req, res) => {
  try {
    const { contributionId } = req.params;
    const contribution = await prisma.budgetContribution.findUnique({
      where: { id: contributionId },
      include: { budget: { select: { userId: true } } }
    });
    if (!contribution) return res.status(404).json({ status: 'error', message: 'Not found' });
    if (contribution.userId !== req.user.id && contribution.budget.userId !== req.user.id)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });
    await prisma.budgetContribution.delete({ where: { id: contributionId } });
    res.json({ status: 'success', message: 'Contribution deleted' });
  } catch (error) {
    console.error('deleteContribution:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── EXPENSES ─────────────────────────────────────────────────────────────────

exports.addExpense = async (req, res) => {
  try {
    const { budgetId } = req.params;
    const {
      category, amount, currency, description,
      date, location, notes,
      paidByUserId,
      splitAmongAll = true
    } = req.body;

    if (!category || amount === undefined || !description)
      return res.status(400).json({ status: 'error', message: 'Category, amount, and description are required' });

    const budget = await prisma.budgetTracker.findUnique({ where: { id: budgetId }, include: { participants: true } });
    if (!budget) return res.status(404).json({ status: 'error', message: 'Budget not found' });

    const isParticipant = budget.participants.some(p => p.userId === req.user.id);
    if (budget.userId !== req.user.id && !isParticipant)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });

    const expenseAmount = parseFloat(amount);

    const expenseData = {
      budgetId,
      userId: req.user.id,
      category,
      amount: expenseAmount,
      currency: currency || budget.currency,
      description,
      date: new Date(date || Date.now()),
    };
    if (location?.trim()) expenseData.location = location.trim();
    if (notes?.trim())    expenseData.notes    = notes.trim();

    // Support multiple payers: paidByUsers = [{ userId, amount }]
    // Fallback to single paidByUserId for backwards compatibility
    let payerList = [];
    if (req.body.paidByUsers && Array.isArray(req.body.paidByUsers) && req.body.paidByUsers.length > 0) {
      payerList = req.body.paidByUsers;
    } else {
      payerList = [{ userId: paidByUserId || req.user.id, amount: expenseAmount }];
    }
    const payerIdSet = new Set(payerList.map(p => p.userId));
    // Primary payer = whoever paid the most (used as payerId on each split row)
    const primaryPayerId = payerList.reduce((a, b) => ((b.amount||0) > (a.amount||0) ? b : a), payerList[0]).userId;

    // One split per participant (debtor) — NOT one per payer×participant
    let splitsData = [];
    if (splitAmongAll && budget.participants.length > 1) {
      const perPerson = Math.floor((expenseAmount / budget.participants.length) * 100) / 100;
      const remainder = parseFloat((expenseAmount - perPerson * budget.participants.length).toFixed(2));
      splitsData = budget.participants.map((p, i) => ({
        payerId:  primaryPayerId,
        debtorId: p.userId,
        amount:   i === budget.participants.length - 1 ? perPerson + remainder : perPerson,
        method:   'EQUAL',
        isPaid:   payerIdSet.has(p.userId)  // settled if debtor is also a payer
      }));
    }

    // Auto-record contributions for each payer so Contributions tab shows real data
    await Promise.all(payerList.map(payer =>
      prisma.budgetContribution.create({
        data: {
          budgetId,
          userId: payer.userId,
          amount: parseFloat(payer.amount) || expenseAmount,
          note: `Paid for: ${description}`
        }
      })
    ));

    const expense = await prisma.expense.create({
      data: {
        ...expenseData,
        ...(splitsData.length > 0 && { splits: { create: splitsData } })
      },
      include: {
        user:   { select: { id: true, name: true, profileImage: true } },
        splits: {
          include: {
            payer:  { select: { id: true, name: true, profileImage: true } },
            debtor: { select: { id: true, name: true, profileImage: true } }
          }
        }
      }
    });

    const normalized = { ...expense, splits: expense.splits.map(s => ({ ...s, user: s.debtor })) };
    res.status(201).json({ status: 'success', data: { expense: normalized } });
  } catch (error) {
    console.error('addExpense:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getExpenses = async (req, res) => {
  try {
    const { budgetId } = req.params;
    const { category, startDate, endDate } = req.query;

    const where = { budgetId };
    if (category) where.category = category;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate)   where.date.lte = new Date(endDate);
    }

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        user:   { select: { id: true, name: true, profileImage: true } },
        splits: {
          include: {
            payer:  { select: { id: true, name: true, profileImage: true } },
            debtor: { select: { id: true, name: true, profileImage: true } }
          }
        }
      },
      orderBy: { date: 'desc' }
    });

    const normalized = expenses.map(exp => ({
      ...exp,
      splits: exp.splits.map(s => ({ ...s, user: s.debtor }))
    }));

    res.json({ status: 'success', data: { expenses: normalized } });
  } catch (error) {
    console.error('getExpenses:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.updateExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const existingExpense = await prisma.expense.findUnique({
      where: { id: expenseId },
      include: { budget: { include: { participants: true } } }
    });
    if (!existingExpense || existingExpense.userId !== req.user.id)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });

    const allowed = ['category', 'amount', 'currency', 'description', 'date', 'location', 'notes'];
    const data = {};
    for (const f of allowed) if (req.body[f] !== undefined) data[f] = req.body[f];
    if (data.amount) data.amount = parseFloat(data.amount);
    if (data.date)   data.date   = new Date(data.date);
    if (data.location !== undefined && !data.location?.trim()) data.location = null;
    if (data.notes    !== undefined && !data.notes?.trim())    data.notes    = null;

    // Rebuild splits if payers or splitAmongAll changed
    const { paidByUsers, paidByUserId, splitAmongAll } = req.body;
    const expenseAmount = data.amount ?? existingExpense.amount;
    const participants  = existingExpense.budget.participants;

    const updated = await prisma.expense.update({
      where: { id: expenseId },
      data,
      include: {
        user:   { select: { id: true, name: true, profileImage: true } },
        splits: {
          include: {
            payer:  { select: { id: true, name: true, profileImage: true } },
            debtor: { select: { id: true, name: true, profileImage: true } }
          }
        }
      }
    });

    // Rebuild splits when payer info is provided
    if ((paidByUsers !== undefined || paidByUserId !== undefined) && participants.length > 1) {
      // Determine new payer list
      let payerList = [];
      if (paidByUsers && Array.isArray(paidByUsers) && paidByUsers.length > 0) {
        payerList = paidByUsers;
      } else if (paidByUserId) {
        payerList = [{ userId: paidByUserId, amount: expenseAmount }];
      }

      if (payerList.length > 0) {
        // Delete ALL old splits first — this is what prevents the 8-way doubling
        await prisma.expenseSplit.deleteMany({ where: { expenseId } });

        if (splitAmongAll !== false) {
          const perPerson = Math.floor((expenseAmount / participants.length) * 100) / 100;
          const remainder = parseFloat((expenseAmount - perPerson * participants.length).toFixed(2));
          const payerIdSet = new Set(payerList.map(p => p.userId));
          const primaryPayerId = payerList.reduce((a, b) => ((b.amount||0) > (a.amount||0) ? b : a), payerList[0]).userId;

          // One split per participant only — fixes the N×M doubling bug
          const splitsData = participants.map((p, i) => ({
            expenseId,
            payerId:  primaryPayerId,
            debtorId: p.userId,
            amount:   i === participants.length - 1 ? perPerson + remainder : perPerson,
            method:   'EQUAL',
            isPaid:   payerIdSet.has(p.userId)
          }));

          if (splitsData.length > 0) {
            await prisma.expenseSplit.createMany({ data: splitsData });
          }
        }

        // Remove old auto-contributions tied to this expense, then re-record
        await prisma.budgetContribution.deleteMany({
          where: {
            budgetId: existingExpense.budgetId,
            note: { startsWith: 'Paid for: ' + existingExpense.description }
          }
        });
        await Promise.all(payerList.map(payer =>
          prisma.budgetContribution.create({
            data: {
              budgetId: existingExpense.budgetId,
              userId: payer.userId,
              amount: parseFloat(payer.amount) || expenseAmount,
              note: `Paid for: ${data.description || existingExpense.description}`
            }
          })
        ));
      }
    }

    // Re-fetch with fresh splits
    const final = await prisma.expense.findUnique({
      where: { id: expenseId },
      include: {
        user:   { select: { id: true, name: true, profileImage: true } },
        splits: {
          include: {
            payer:  { select: { id: true, name: true, profileImage: true } },
            debtor: { select: { id: true, name: true, profileImage: true } }
          }
        }
      }
    });
    const normalized = { ...final, splits: final.splits.map(s => ({ ...s, user: s.debtor })) };
    res.json({ status: 'success', data: { expense: normalized } });
  } catch (error) {
    console.error('updateExpense:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deleteExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const expense = await prisma.expense.findUnique({ where: { id: expenseId }, select: { userId: true } });
    if (!expense || expense.userId !== req.user.id)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });
    await prisma.expense.delete({ where: { id: expenseId } });
    res.json({ status: 'success', message: 'Expense deleted' });
  } catch (error) {
    console.error('deleteExpense:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.splitExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const { splits } = req.body;

    if (!splits || !Array.isArray(splits) || splits.length === 0)
      return res.status(400).json({ status: 'error', message: 'Splits array is required' });

    const expense = await prisma.expense.findUnique({ where: { id: expenseId }, select: { userId: true, amount: true } });
    if (!expense || expense.userId !== req.user.id)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });

    const totalSplit = splits.reduce((sum, s) => sum + parseFloat(s.amount), 0);
    if (Math.abs(totalSplit - expense.amount) > 0.01)
      return res.status(400).json({ status: 'error', message: 'Split amounts must equal expense total' });

    await prisma.expenseSplit.deleteMany({ where: { expenseId } });

    const created = await Promise.all(splits.map(split =>
      prisma.expenseSplit.create({
        data: {
          expenseId,
          payerId:  expense.userId,
          debtorId: split.userId,
          amount:   parseFloat(split.amount),
          method:   'CUSTOM',
          isPaid:   split.userId === expense.userId
        },
        include: {
          payer:  { select: { id: true, name: true, profileImage: true } },
          debtor: { select: { id: true, name: true, profileImage: true } }
        }
      })
    ));

    res.status(201).json({ status: 'success', data: { splits: created } });
  } catch (error) {
    console.error('splitExpense:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.markSplitPaid = async (req, res) => {
  try {
    const { splitId } = req.params;
    const split = await prisma.expenseSplit.findUnique({ where: { id: splitId } });
    if (!split) return res.status(404).json({ status: 'error', message: 'Split not found' });
    if (split.debtorId !== req.user.id && split.payerId !== req.user.id)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });
    const updated = await prisma.expenseSplit.update({ where: { id: splitId }, data: { isPaid: true, paidAt: new Date() } });
    res.json({ status: 'success', data: { split: updated } });
  } catch (error) {
    console.error('markSplitPaid:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── BUDGET SUMMARY ───────────────────────────────────────────────────────────

exports.getBudgetSummary = async (req, res) => {
  try {
    const { budgetId } = req.params;

    const budget = await prisma.budgetTracker.findUnique({
      where: { id: budgetId },
      include: {
        expenses:      { include: { splits: true } },
        participants:  { include: { user: { select: { id: true, name: true, email: true, profileImage: true } } } },
        contributions: { include: { user: { select: { id: true, name: true, profileImage: true } } } }
      }
    });

    if (!budget) return res.status(404).json({ status: 'error', message: 'Budget not found' });

    const isParticipant = budget.participants.some(p => p.userId === req.user.id);
    if (budget.userId !== req.user.id && !isParticipant)
      return res.status(403).json({ status: 'error', message: 'Access denied' });

    // Totals
    const totalSpent   = budget.expenses.reduce((s, e) => s + e.amount, 0);
    const remaining    = budget.totalBudget - totalSpent;
    const percentSpent = budget.totalBudget > 0 ? (totalSpent / budget.totalBudget) * 100 : 0;

    // By category
    const byCategory = {};
    budget.expenses.forEach(e => {
      if (!byCategory[e.category]) byCategory[e.category] = { total: 0, count: 0, percentage: 0 };
      byCategory[e.category].total += e.amount;
      byCategory[e.category].count += 1;
    });
    Object.keys(byCategory).forEach(cat => {
      byCategory[cat].percentage = totalSpent > 0 ? (byCategory[cat].total / totalSpent) * 100 : 0;
    });

    const topCategory   = Object.entries(byCategory).sort((a, b) => b[1].total - a[1].total)[0]?.[0] || null;
    const dailyAverage  = (budget.startDate && budget.endDate)
      ? totalSpent / Math.max(1, Math.ceil((new Date(budget.endDate) - new Date(budget.startDate)) / 86400000))
      : 0;

    // Contributions
    const totalContributed      = budget.contributions.reduce((s, c) => s + c.amount, 0);
    const remainingContribution = Math.max(0, budget.totalBudget - totalContributed);

    const contribByUser = {};
    budget.participants.forEach(p => {
      contribByUser[p.userId] = { user: p.user, shareAmount: p.shareAmount, contributed: 0, remaining: p.shareAmount };
    });
    budget.contributions.forEach(c => {
      if (contribByUser[c.userId]) contribByUser[c.userId].contributed += c.amount;
    });
    Object.values(contribByUser).forEach(u => {
      u.remaining = Math.max(0, u.shareAmount - u.contributed);
      u.isPaid    = u.remaining < 0.01;
    });

    const contributorsList = Object.values(contribByUser);
    const unpaidMembers    = contributorsList.filter(u => !u.isPaid);
    const paidMembers      = contributorsList.filter(u => u.isPaid);

    // Settlements
    const { net, settlements } = calculateSettlements(budget.expenses, budget.participants);

    const userMap = {};
    budget.participants.forEach(p => { userMap[p.userId] = p.user; });

    const SYM = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', INR: '₹', NPR: 'रू' };
    const sym = SYM[budget.currency] || budget.currency;

    const enrichedSettlements = settlements.map(s => ({
      ...s,
      fromUser:  userMap[s.fromUserId] || { name: 'Unknown' },
      toUser:    userMap[s.toUserId]   || { name: 'Unknown' },
      statement: `${userMap[s.fromUserId]?.name || '?'} owes ${userMap[s.toUserId]?.name || '?'} ${sym}${s.amount.toFixed(2)}`
    }));

    const balances = Object.entries(net).map(([userId, balance]) => ({
      user:    userMap[userId] || { id: userId, name: 'Unknown' },
      balance: parseFloat(balance.toFixed(2)),
      status:  balance > 0.01 ? 'owed' : balance < -0.01 ? 'owes' : 'settled'
    }));

    res.json({
      status: 'success',
      data: {
        totalBudget: budget.totalBudget,
        totalSpent, remaining, percentSpent,
        currency: budget.currency,
        expenseCount: budget.expenses.length,
        topCategory, dailyAverage,
        byCategory,
        totalContributed, remainingContribution,
        contributorsList, unpaidMembers, paidMembers,
        settlements: enrichedSettlements,
        balances,
        participantCount: budget.participants.length
      }
    });
  } catch (error) {
    console.error('getBudgetSummary:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── USER SEARCH ──────────────────────────────────────────────────────────────

exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2)
      return res.status(400).json({ status: 'error', message: 'Query must be at least 2 characters' });

    const users = await prisma.user.findMany({
      where: {
        AND: [
          { id: { not: req.user.id } },
          { OR: [
            { name:  { contains: q.trim(), mode: 'insensitive' } },
            { email: { contains: q.trim(), mode: 'insensitive' } }
          ]}
        ]
      },
      select: { id: true, name: true, email: true, profileImage: true },
      take: 10,
      orderBy: { name: 'asc' }
    });

    res.json({ status: 'success', data: { users } });
  } catch (error) {
    console.error('searchUsers:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};