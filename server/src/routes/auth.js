import { Router } from 'express';
import {
  SESSION_COOKIE,
  isAuthRequired,
  safeComparePassword,
  signSessionToken,
  verifySessionToken,
} from '../middleware/auth.js';

const router = Router();

router.get('/status', (req, res) => {
  const required = isAuthRequired();
  const cookieToken = req.cookies?.[SESSION_COOKIE];
  const authenticated = !required || verifySessionToken(cookieToken);
  res.json({
    authRequired: required,
    authenticated,
  });
});

router.post('/login', (req, res) => {
  if (!isAuthRequired()) {
    return res.json({ authenticated: true, authRequired: false });
  }
  if (!process.env.APP_PASSWORD || !process.env.APP_PASSWORD.trim()) {
    return res.status(503).json({
      error: 'APP_PASSWORD is not configured on the server.',
    });
  }
  const { password } = req.body || {};
  if (!safeComparePassword(password)) {
    return res.status(401).json({ error: 'Invalid password' });
  }

  const token = signSessionToken('owner');
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isHttps),
    maxAge: 1000 * 60 * 60 * 24 * 14,
    path: '/',
  });

  return res.json({ authenticated: true, authRequired: true });
});

router.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ authenticated: false });
});

export default router;
