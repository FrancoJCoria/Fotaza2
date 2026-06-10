import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import sharp from 'sharp';

// Configurar Cloudinary con tus variables de entorno
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Configurar Multer para almacenar temporalmente el archivo en memoria
const storage = multer.memoryStorage();
export const uploadMiddleware = multer({ storage });


//Función que procesa el buffer con Sharp adaptándose al tamaño real de la foto y sube a Cloudinary

export const uploadToCloudinary = async (fileBuffer, hasCopyright = false, watermarkText = '') => {
  let bufferAProcesar = fileBuffer;

  if (hasCopyright && watermarkText) {
    console.log('🎨 Adaptando marcas de agua con Sharp según las dimensiones reales...');
    
    // 1. Instanciamos Sharp con la imagen original
    const imagePipeline = sharp(fileBuffer);
    
    // 2. Extraemos los metadatos reales de la foto para saber su tamaño físico exacto
    const metadata = await imagePipeline.metadata();
    const width = metadata.width || 800;
    const height = metadata.height || 600;

    // 3. Creamos el SVG con el tamaño EXACTO de la imagen original
    const svgText = `
      <svg width="${width}" height="${height}">
        <style>
          .watermark { 
            fill: rgba(255, 255, 255, 0.45); 
            font-size: 70px; 
            font-family: Arial, sans-serif; 
            font-weight: bold; 
          }
        </style>
        <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" class="watermark">
          ${watermarkText.trim()}
        </text>
      </svg>
    `;

    // 4. Hacemos el composite. Al medir exactamente lo mismo, jamás se desbordará
    bufferAProcesar = await imagePipeline
      .composite([{
        input: Buffer.from(svgText),
        gravity: 'center'
      }])
      .toBuffer();
  }

  // 5. Subimos el buffer final modificado a Cloudinary
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: 'fotaza2_publications' }, 
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    
    uploadStream.end(bufferAProcesar);
  });
};