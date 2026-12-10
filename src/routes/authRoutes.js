import { Router } from 'express';
import {
  register,
  registerAdmin,
  login,
  logout,
  getMe,
  updateProfile,
  updatePassword,
  upgradeUserToSeller,
} from '../controllers/authController.js';
import { forgotPassword, verifyResetToken, resetPassword } from '../controllers/passwordResetController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { issueCsrfToken } from '../middlewares/csrfAndCookieMiddleware.js';
import { validateRegisterPayload, validateLoginPayload } from '../middlewares/validationMiddleware.js';
import {
  authLimiter,
  adminRegisterLimiter,
  passwordResetLimiter,
} from '../middlewares/rateLimitMiddleware.js';

const router = Router();

// Jeton CSRF pour les formulaires et appels navigateurs
router.get('/csrf-token', issueCsrfToken);

// Routes publiques d'authentification protégées par des limiteurs de débit et validation stricte
router.post('/register', authLimiter, validateRegisterPayload, register);
router.post('/register-admin', adminRegisterLimiter, registerAdmin);
router.post('/login', authLimiter, validateLoginPayload, login);
router.post('/logout', logout);

// Routes de réinitialisation sécurisée de mot de passe
router.post('/forgot-password', passwordResetLimiter, forgotPassword);
router.get('/verify-reset-token/:token', passwordResetLimiter, verifyResetToken);
router.post('/reset-password', passwordResetLimiter, resetPassword);

// Routes privées du profil utilisateur connecté
router.get('/me', protect, getMe);
router.patch('/update-profile', protect, updateProfile);
router.post('/upgrade-seller', protect, upgradeUserToSeller);
router.patch('/update-password', protect, updatePassword);

export default router;
