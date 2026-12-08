import { Router } from 'express';
import { getCurrentClient, loginClient, logoutClient, registerClient } from '../controllers/clients.js';
import { requireClient } from '../middleware/requireClient.js';

const router = Router();

router.post('/register', registerClient);
router.post('/login', loginClient);
router.post('/logout', logoutClient);
router.get('/me', requireClient, getCurrentClient);

export default router;
