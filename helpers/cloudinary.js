import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import sharp from 'sharp';

// ── Configuración de Cloudinary ───────────────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ── Multer: memoria RAM (sin disco) ──────────────────────────────────────────
const storage = multer.memoryStorage();

export const uploadMiddleware = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB por archivo
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Solo se permiten archivos de imagen.'), false);
    }
    cb(null, true);
  }
});

function escapeXml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ── Procesa UN buffer con Sharp (marca de agua opcional) y lo sube a Cloudinary
export const uploadToCloudinary = async (fileBuffer, hasCopyright = false, watermarkText = '') => {
  let bufferAProcesar = fileBuffer;
  const safeWatermark = typeof watermarkText === 'string' ? watermarkText.trim().slice(0, 60) : '';

  if (hasCopyright && safeWatermark !== '') {
    const imagePipeline = sharp(fileBuffer);
    const metadata = await imagePipeline.metadata();
    const width  = metadata.width  || 800;
    const height = metadata.height || 600;

    const svgText = `
      <svg width="${width}" height="${height}">
        <style>
          .watermark {
            fill: rgba(255,255,255,0.45);
            font-size: 70px;
            font-family: Arial, sans-serif;
            font-weight: bold;
          }
        </style>
        <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" class="watermark">
          ${escapeXml(safeWatermark)}
        </text>
      </svg>`;

    bufferAProcesar = await imagePipeline
      .composite([{ input: Buffer.from(svgText), gravity: 'center' }])
      .toBuffer();
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'fotaza2_publications' },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(bufferAProcesar);
  });
};

// ── Sube un array de buffers en paralelo (Promise.all) ────────────────────────
// Cada archivo recibe la misma configuración de copyright/watermark.
export const uploadManyToCloudinary = async (files, hasCopyright = false, watermarkText = '') => {
  const uploadPromises = files.map(file =>
    uploadToCloudinary(file.buffer, hasCopyright, watermarkText)
  );
  return Promise.all(uploadPromises); // array de resultados de Cloudinary
};