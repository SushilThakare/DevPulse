import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  generateReport,
  generateCurrentWeekReport,
  getReportStatus,
  listReports,
  getSnapshot,
} from '../controllers/reportController';

const router = Router();

// Every report route requires a valid JWT
router.use(authenticate);

// Trigger a report for the current week (or ?weekNumber=&year=)
router.post('/generate', generateReport);
router.get('/current-week', generateCurrentWeekReport);

// Poll one report
router.get('/status/:reportId', getReportStatus);

// Snapshot for a given week — declared before "/" is irrelevant, but keep it above catch-alls
router.get('/snapshot/:weekNumber/:year', getSnapshot);

// List reports, newest first
router.get('/', listReports);

export default router;
