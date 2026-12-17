import { Router } from 'express';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import passport from '../config/passport.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { env } from '../config/environment.js';
import { issueCsrfToken, refreshCsrfToken } from '../middleware/csrf.middleware.js';
import { audit } from '../utils/audit.js';
import { isValidEmailAddress } from '../utils/validation.js';

const router = Router();
const tokenLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Wait 15 minutes before trying again.' }
});

const googleStartLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many Google sign-in attempts. Please try again later.' } });
const googleCallbackLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many Google sign-in callbacks. Please try again later.' } });

function tokenMatches(candidate) {
  if (typeof candidate !== 'string' || !candidate || candidate.length > 512 || typeof env.adminAccessToken !== 'string' || env.adminAccessToken.length < 32) return false;
  const expectedDigest = crypto.createHash('sha256').update(env.adminAccessToken, 'utf8').digest();
  const candidateDigest = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  return crypto.timingSafeEqual(expectedDigest, candidateDigest);
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, photo: user.photo, role: user.role };
}

router.get('/providers', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ google: Boolean(env.googleClientId && env.googleClientSecret), token: Boolean(env.adminAccessToken && env.adminAccessToken.length >= 32) });
});

router.post('/token', tokenLoginLimiter, async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('Pragma', 'no-cache');
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    const validToken = tokenMatches(token);

    if (!isValidEmailAddress(email) || email !== env.adminEmail || !validToken) {
      return res.status(401).json({ error: 'Invalid email or access token.' });
    }

    let user = await User.findOne({ email: env.adminEmail });
    if (user && !user.isActive) {
      return res.status(403).json({ error: 'This admin account is disabled.' });
    }

    if (!user) {
      user = await User.create({
        email: env.adminEmail,
        name: 'Mukamyi Izere Arcange',
        role: 'SUPER_ADMIN',
        isActive: true,
        lastLogin: new Date()
      });
    } else {
      user.role = 'SUPER_ADMIN';
      user.lastLogin = new Date();
      await user.save();
    }

    req.session.regenerate(error => {
      if (error) return next(error);
      req.login(user, async loginError => {
        if (loginError) return next(loginError);
        refreshCsrfToken(req);
        await audit(req, 'LOGIN', 'auth', 'Admin token login');
        res.set('Cache-Control', 'no-store');
        return res.json({ user: publicUser(user) });
      });
    });
  } catch (error) {
    next(error);
  }
});

router.get('/google', googleStartLimiter, (req, res, next) => {
  if (!env.googleClientId || !env.googleClientSecret) {
    return res.status(404).json({ error: 'Google sign-in is not enabled.' });
  }
  return passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
    state: true
  })(req, res, next);
});

router.get('/google/callback', googleCallbackLimiter, (req, res, next) => {
  if (!env.googleClientId || !env.googleClientSecret) {
    return res.redirect(env.adminUrl.replace(/\/$/, '') + '/?error=google-disabled');
  }
  return passport.authenticate('google', {
    failureRedirect: env.adminUrl.replace(/\/$/, '') + '/?error=unauthorized'
  })(req, res, error => {
    if (error) return next(error);
    const user = req.user;
    req.session.regenerate(sessionError => {
      if (sessionError) return next(sessionError);
      req.login(user, async loginError => {
        if (loginError) return next(loginError);
        refreshCsrfToken(req);
        await audit(req, 'LOGIN', 'auth', 'Admin Google login');
        return res.redirect(env.adminUrl);
      });
    });
  });
});

router.get('/me', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ user: publicUser(req.user) });
});

router.get('/csrf', requireAuth, issueCsrfToken);

router.post('/logout', (req, res, next) => {
  const user = req.user;
  req.logout(error => {
    if (error) return next(error);
    if (user) audit(req, 'LOGOUT', 'auth', 'Admin logout', user._id);
    req.session.destroy(() => res.status(204).end());
  });
});

export default router;
