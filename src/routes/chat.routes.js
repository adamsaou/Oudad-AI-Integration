import { Router } from 'express';
import { handleChat } from '../controllers/chat.controller.js';

const router = Router();

// POST /api/chat — streaming conversational endpoint
router.post('/chat', handleChat);

export default router;
