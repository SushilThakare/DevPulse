import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getDashboardStats,
  getDashboardActivity,
  getDashboardRepos,
  getDashboardRateLimit,
} from '../controllers/dashboardController';

const router = Router();

// All dashboard routes require a valid JWT
router.use(authenticate);

router.get('/stats', getDashboardStats);
router.get('/activity', getDashboardActivity);
router.get('/repos', getDashboardRepos);
router.get('/ratelimit', getDashboardRateLimit);

export default router;
