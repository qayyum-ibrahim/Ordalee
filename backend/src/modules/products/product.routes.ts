import { Router } from 'express';
import { createProduct, deleteProduct, listProducts, updateProduct } from './product.controller';

const router = Router({ mergeParams: true });
router.get('/', listProducts);
router.post('/', createProduct);
router.patch('/:id', updateProduct);
router.delete('/:id', deleteProduct);

export default router;
