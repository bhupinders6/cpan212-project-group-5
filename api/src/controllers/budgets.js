import Budget from '../models/budgetDocument.js';

export const getBudgets = async (req, res) => {
  res.json(await Budget.find({ clientId: req.client.id }));
};

export const getBudgetById = async (req, res) => {
  const budget = await Budget.findOne({ id: req.params.id, clientId: req.client.id });
  if (!budget) {
    return res.status(404).json({ message: 'Budget not found' });
  }
  res.json(budget);
};

export const createBudget = async (req, res) => {
  const budget = await Budget.create({ ...req.body, userId: req.client.id, clientId: req.client.id });
  res.status(201).json(budget);
};

export const updateBudget = async (req, res) => {
  const budget = await Budget.findOneAndUpdate(
    { id: req.params.id, clientId: req.client.id },
    { ...req.body, userId: req.client.id },
    { returnDocument: 'after', runValidators: true }
  );
  if (!budget) {
    return res.status(404).json({ message: 'Budget not found' });
  }
  res.json(budget);
};

export const deleteBudget = async (req, res) => {
  const budget = await Budget.findOneAndDelete({ id: req.params.id, clientId: req.client.id });
  if (!budget) {
    return res.status(404).json({ message: 'Budget not found' });
  }
  res.status(204).send();
};
