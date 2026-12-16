import { Router } from 'express';
import { githubStart, githubCallback } from '../controllers/authController';

const router = Router();

// Step 1: redirect the browser to GitHub's consent screen
router.get('/github', githubStart);

// Step 2: GitHub redirects back with ?code=...
// Both paths are mounted so whichever callback URL is registered
// in the GitHub OAuth App settings will work.
router.get('/callback', githubCallback);
router.get('/github/callback', githubCallback);

export default router;
