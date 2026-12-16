import express from 'express';
import { aiChat, getRecommendations } from '../controllers/aiController.js';

const router = express.Router();

router.post('/chat', aiChat);
router.get('/recommendations/:productId', getRecommendations);

export default router;
