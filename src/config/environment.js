import dotenv from 'dotenv';

// Chargement des variables d'environnement
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

const KNOWN_WEAK_SECRETS = new Set([
  'dev_jwt_secret_change_me_in_production_key_32_chars',
  'vicky_shop_ultra_secure_jwt_token_secret_key_2026_abidjan',
  'vicky_admin_secret_key_2026_abidjan_master',
]);

// Validation des secrets critiques en environnement de production
if (isProduction) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length === 0) {
    throw new Error('CRITIQUE SÉCURITÉ : JWT_SECRET est absent en production.');
  }
  if (process.env.JWT_SECRET.length < 32 || KNOWN_WEAK_SECRETS.has(process.env.JWT_SECRET)) {
    console.error('CRITIQUE SÉCURITÉ : JWT_SECRET trop court ou égal à une valeur d\'exemple. Remplacez-le immédiatement sur votre hébergeur.');
  }
  const adminKey = (
    process.env.AD_PW ||
    process.env.ADMIN_REGISTRATION_SECRET ||
    process.env.ADMIN_SECRET_KEY ||
    process.env.ADMIN_SECRET ||
    ''
  ).trim();
  if (!adminKey || adminKey.length < 16 || KNOWN_WEAK_SECRETS.has(adminKey)) {
    console.warn('AVERTISSEMENT SÉCURITÉ : Clé secrète administrateur absente ou faible en production. Inscription admin désactivée.');
  }
}

/**
 * Configuration centralisée et durcie de l'application Vicky-Shop.
 */
export const config = {
  env: process.env.NODE_ENV || 'development',
  isProduction,
  port: parseInt(process.env.PORT || '5000', 10),

  cors: {
    allowedOrigins: (process.env.ALLOW_ORIGINS || process.env.ALLOWED_ORIGINS || process.env.CORS_ORIGIN)
      ? (process.env.ALLOW_ORIGINS || process.env.ALLOWED_ORIGINS || process.env.CORS_ORIGIN)
          .split(',')
          .map((origin) => origin.trim().replace(/\/+$/, ''))
          .filter(Boolean)
      : [
          'http://localhost:3000',
          'http://127.0.0.1:5500',
          'http://localhost:5173',
          'http://127.0.0.1:5173',
        ],
  },

  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/vickyshop_db',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev_jwt_secret_change_me_in_production_key_32_chars',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  admin: {
    secretKey: (
      process.env.AD_PW ||
      process.env.ADMIN_REGISTRATION_SECRET ||
      process.env.ADMIN_SECRET_KEY ||
      process.env.ADMIN_SECRET ||
      (isProduction ? '' : 'vicky_admin_secret_key_2026_abidjan_master')
    ).trim(),
  },

  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: isProduction ? 200 : 2000,
  },

  brevo: {
    apiKey: (process.env.BREVO_API_KEY || process.env.SENDINBLUE_API_KEY || '').trim(),
    senderEmail: (process.env.BREVO_SENDER_EMAIL || process.env.SENDER_EMAIL || 'contact@vickyshop.ci').trim(),
    senderName: (process.env.BREVO_SENDER_NAME || process.env.SENDER_NAME || 'Vicky-Shop Abidjan').trim(),
  },

  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
    url: (process.env.CLOUDINARY_URL || '').trim(),
    folder: process.env.CLOUDINARY_FOLDER || 'vickyshop/products',
  },

  gemini: {
    apiKey: (process.env.GEMINI_API_KEY || '').trim(),
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  },
};
