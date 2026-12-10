import crypto from 'crypto';
import { config } from '../config/environment.js';

export const AUTH_COOKIE_NAME = 'vicky_auth_token';
export const CSRF_COOKIE_NAME = 'vicky_csrf_token';

/**
 * Parse l'en-tête HTTP Cookie sans dépendance externe.
 * @param {import('express').Request} req
 * @returns {Record<string, string>}
 */
export const parseCookies = (req) => {
  const header = req.headers?.cookie;
  const cookies = {};
  if (!header || typeof header !== 'string') return cookies;

  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  });
  return cookies;
};

/**
 * Middleware qui peuple req.cookies sur chaque requête entrante.
 */
export const attachCookies = (req, res, next) => {
  req.cookies = parseCookies(req);
  next();
};

const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: config.isProduction,
  sameSite: config.isProduction ? 'none' : 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 jours
});

const getCsrfCookieOptions = () => ({
  httpOnly: false, // Doit être lisible par le client pour l'envoyer dans X-CSRF-Token
  secure: config.isProduction,
  sameSite: config.isProduction ? 'none' : 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

/**
 * Génère et attache le cookie de session JWT (HttpOnly) et le cookie CSRF.
 * @param {import('express').Response} res
 * @param {string} token
 * @returns {string} Le jeton CSRF généré
 */
export const setAuthCookies = (res, token) => {
  const csrfToken = crypto.randomBytes(32).toString('hex');
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
  return csrfToken;
};

/**
 * Supprime proprement les cookies de session et CSRF lors de la déconnexion.
 * @param {import('express').Response} res
 */
export const clearAuthCookies = (res) => {
  const clearOpts = {
    secure: config.isProduction,
    sameSite: config.isProduction ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(AUTH_COOKIE_NAME, { ...clearOpts, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...clearOpts, httpOnly: false });
};

/**
 * Génère ou renouvelle un jeton CSRF pour les visiteurs / formulaires avant connexion.
 */
export const issueCsrfToken = (req, res) => {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfToken = existing || crypto.randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
  res.status(200).json({
    status: 'success',
    csrfToken,
  });
};

/**
 * Protection CSRF (Double Submit Cookie) :
 * Exige que le header `X-CSRF-Token` corresponde au cookie `vicky_csrf_token`
 * pour toute requête mutante authentifiée par cookie.
 */
export const verifyCsrfProtection = (req, res, next) => {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  const hasAuthCookie = Boolean(req.cookies?.[AUTH_COOKIE_NAME]);
  if (!hasAuthCookie) {
    // Requête anonyme ou authentifiée par Bearer explicite (non vulnérable au CSRF cookie)
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || typeof headerToken !== 'string') {
    return res.status(403).json({
      status: 'error',
      code: 'CSRF_TOKEN_MISSING',
      message: 'Jeton de sécurité CSRF manquant.',
    });
  }

  const bufA = Buffer.from(cookieToken);
  const bufB = Buffer.from(headerToken);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return res.status(403).json({
      status: 'error',
      code: 'CSRF_TOKEN_INVALID',
      message: 'Jeton de sécurité CSRF invalide.',
    });
  }

  next();
};
