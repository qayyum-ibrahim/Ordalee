import { Router } from 'express';
import { createExpense, listExpenses, removeExpense } from './expense.controller';

const router = Router({ mergeParams: true });
router.get('/', listExpenses);
router.post('/', createExpense);
router.delete('/:id', removeExpense);

export default router;
