import express from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderToPaid,
  getSellerOrders,
} from '../controllers/orderController.js';
import { protect, seller } from '../middleware/auth.js';

const router = express.Router();

router.route('/').post(protect, createOrder);
router.get('/myorders', protect, getMyOrders);
router.get('/seller', protect, seller, getSellerOrders);
router.route('/:id').get(protect, getOrderById);
router.put('/:id/pay', protect, updateOrderToPaid);

export default router;
