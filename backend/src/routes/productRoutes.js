import express from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getMyProducts,
  createProductReview,
  aiGenerateDescription,
} from '../controllers/productController.js';
import { protect, seller } from '../middleware/auth.js';

const router = express.Router();

router.route('/').get(getProducts).post(protect, seller, createProduct);
router.get('/seller/my', protect, seller, getMyProducts);
router.post('/ai/generate-description', protect, seller, aiGenerateDescription);
router.route('/:id').get(getProductById).put(protect, seller, updateProduct).delete(protect, seller, deleteProduct);
router.post('/:id/reviews', protect, createProductReview);

export default router;
