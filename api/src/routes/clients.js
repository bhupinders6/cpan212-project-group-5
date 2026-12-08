import { Router } from 'express';
import { getCurrentClient, loginClient, registerClient } from '../controllers/clients.js';

const router = Router();

router.post('/register', registerClient);
router.post('/login', loginClient);
router.get('/me', getCurrentClient);

export default router;
