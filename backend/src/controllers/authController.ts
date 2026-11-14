import axios from 'axios';
import { Request, Response } from 'express';
import { prisma } from '../config/database';
import jwt from 'jsonwebtoken';

export const githubCallback = async (req: Request, res: Response) => {
  const { code } = req.query;
  if (!code) return res.redirect(`${process.env.FRONTEND_URL}/login?error=no_code`);

  try {
    // Exchange code for GitHub access_token
    const tokenRes = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      },
      { headers: { Accept: 'application/json' } }
    );

    const accessToken = tokenRes.data.access_token;

    // Get user profile from GitHub
    const userRes = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/vnd.github.v3+json' },
    });

    const gh = userRes.data;

    // Upsert user in DB
    const user = await prisma.user.upsert({
      where: { githubId: String(gh.id) },
      update: { displayName: gh.name || gh.login, avatarUrl: gh.avatar_url, accessToken },
      create: {
        githubId: String(gh.id), username: gh.login,
        displayName: gh.name || gh.login, email: gh.email,
        avatarUrl: gh.avatar_url, accessToken,
      },
    });

    const jwtToken = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET!,
      { expiresIn: '30d' }
    );

    res.redirect(`${process.env.FRONTEND_URL}/auth/callback?token=${jwtToken}`);
  } catch (err) {
    console.error('OAuth error:', err);
    res.redirect(`${process.env.FRONTEND_URL}/login?error=oauth_failed`);
  }
};