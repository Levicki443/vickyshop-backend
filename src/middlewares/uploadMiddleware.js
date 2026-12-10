import multer from 'multer';

// Stockage en mémoire vive (Buffer) pour transmission directe vers Cloudinary
const storage = multer.memoryStorage();

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];

/**
 * Vérifie la signature binaire réelle (Magic Bytes) d'un Buffer image
 * afin de bloquer tout fichier exécutable ou script renommé en .jpg/.png.
 * @param {Buffer} buffer
 * @returns {boolean}
 */
const hasValidImageMagicBytes = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  // JPEG : FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }

  // PNG : 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }

  // WEBP : RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }

  // AVIF : ....ftypavif ou ....ftypavis
  const ftyp = buffer.subarray(4, 12).toString('ascii');
  if (ftyp === 'ftypavif' || ftyp === 'ftypavis') {
    return true;
  }

  return false;
};

const fileFilter = (req, file, cb) => {
  const mimeAllowed = ALLOWED_MIME_TYPES.includes(file.mimetype);
  const dotIdx = file.originalname.lastIndexOf('.');
  const ext = dotIdx !== -1 ? file.originalname.toLowerCase().slice(dotIdx) : '';
  const extAllowed = ALLOWED_EXTENSIONS.includes(ext);

  if (mimeAllowed && extAllowed) {
    cb(null, true);
  } else {
    cb(
      new Error(
        'Format de fichier non supporté. Seules les images aux formats JPG, JPEG, PNG, WEBP et AVIF sont acceptées.'
      ),
      false
    );
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // Limite stricte de 5 Mo par image
    files: 5, // Maximum 5 fichiers simultanés
  },
  fileFilter,
});

const verifyUploadedBuffers = (req, res, next) => {
  const filesToCheck = [];
  if (req.file) filesToCheck.push(req.file);
  if (Array.isArray(req.files)) filesToCheck.push(...req.files);

  for (const file of filesToCheck) {
    if (!hasValidImageMagicBytes(file.buffer)) {
      return res.status(400).json({
        status: 'error',
        message: 'Le contenu binaire du fichier ne correspond pas à une image valide.',
      });
    }
  }
  next();
};

export const uploadSingleImage = [upload.single('image'), verifyUploadedBuffers];
export const uploadMultipleImages = [upload.array('images', 5), verifyUploadedBuffers];
