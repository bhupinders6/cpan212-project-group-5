import { Router } from 'express';
import { getCurrentClient, loginClient, logoutClient, registerClient } from '../controllers/clients.js';

const router = Router();

router.post('/register', registerClient);
router.post('/login', loginClient);
router.post('/logout', logoutClient);
router.get('/me', getCurrentClient);

export default router;
