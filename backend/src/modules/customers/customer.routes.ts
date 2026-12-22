import { Router } from 'express';
import { cancelPayment, createPayment, getCustomer, listCustomers, updateCustomer } from './customer.controller';

export const customerRoutes = Router({ mergeParams: true });
customerRoutes.get('/', listCustomers);
customerRoutes.get('/:id', getCustomer);
customerRoutes.patch('/:id', updateCustomer);

export const paymentRoutes = Router({ mergeParams: true });
paymentRoutes.post('/', createPayment);
paymentRoutes.patch('/:id/cancel', cancelPayment);
