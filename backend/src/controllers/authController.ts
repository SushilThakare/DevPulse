import axios from 'axios';
import { Request, Response } from 'express';
import { prisma } from '../config/database';
import type { AuthRequest } from '../middleware/auth';
import jwt from 'jsonwebtoken';

function frontendUrl(): string {
  return process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:3000';
}

/**
 * Step 1 of OAuth: send the browser to GitHub's consent screen.
 * Open in a browser: GET /api/auth/github
 */
export const githubStart = (_req: Request, res: Response): void => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    res.status(500).json({ success: false, error: 'GITHUB_CLIENT_ID is not configured' });
    return;
  }

  const redirectUri =
    process.env.GITHUB_CALLBACK_URL ||
    `http://localhost:${process.env.PORT || 5055}/api/auth/callback`;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'read:user repo',
  });

  res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
};

/**
 * Step 2 of OAuth: GitHub redirects here with ?code=...
 * Exchange the code for a token, upsert the user, sign a JWT, send it to the frontend.
 */
export const githubCallback = async (req: Request, res: Response): Promise<void> => {
  const { code, error } = req.query;

  if (error) {
    res.redirect(`${frontendUrl()}/login?error=access_denied`);
    return;
  }
  if (!code || typeof code !== 'string') {
    res.redirect(`${frontendUrl()}/login?error=no_code`);
    return;
  }

  try {
    // Exchange the temporary code for a real GitHub access token
    const tokenRes = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: process.env.GITHUB_CALLBACK_URL,
      },
      { headers: { Accept: 'application/json' } }
    );

    const accessToken = tokenRes.data.access_token as string | undefined;
    if (!accessToken) {
      throw new Error(tokenRes.data.error_description || 'No access token returned by GitHub');
    }

    // Fetch the GitHub profile
    const userRes = await axios.get('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github.v3+json',
      },
    });

    const gh = userRes.data;

    // Upsert: first login creates the user, later logins refresh profile + token
    const user = await prisma.user.upsert({
      where: { githubId: String(gh.id) },
      update: {
        username: gh.login,
        displayName: gh.name || gh.login,
        avatarUrl: gh.avatar_url,
        accessToken,
      },
      create: {
        githubId: String(gh.id),
        username: gh.login,
        displayName: gh.name || gh.login,
        email: gh.email,
        avatarUrl: gh.avatar_url,
        accessToken,
      },
    });

    const jwtToken = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET as string,
      { expiresIn: (process.env.JWT_EXPIRES_IN || '30d') as jwt.SignOptions['expiresIn'] }
    );

    res.redirect(`${frontendUrl()}/auth/callback?token=${jwtToken}`);
  } catch (err) {
    console.error('OAuth error:', err);
    res.redirect(`${frontendUrl()}/login?error=oauth_failed`);
  }
};

/**
 * GET /api/auth/me — return the logged-in user's public profile.
 * Requires `Authorization: Bearer <token>`. Never returns the GitHub access token.
 */
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        avatarUrl: true,
        createdAt: true,
      },
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    res.json({ success: true, user });
  } catch (err) {
    console.error('Failed to load current user:', err);
    res.status(500).json({ success: false, error: 'Failed to load current user' });
  }
};
