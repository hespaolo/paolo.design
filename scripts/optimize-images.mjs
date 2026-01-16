import sharp from 'sharp';
import { readdir, stat, mkdir } from 'fs/promises';
import { join, extname, basename, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');
const publicDir = join(projectRoot, 'public');

// Configuration
const MAX_WIDTH = 1600;
const WEBP_QUALITY = 80;
const TARGET_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.JPG', '.JPEG', '.PNG'];

async function getFilesRecursively(dir, files = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    
    if (entry.isDirectory()) {
      await getFilesRecursively(fullPath, files);
    } else if (TARGET_EXTENSIONS.includes(extname(entry.name))) {
      files.push(fullPath);
    }
  }
  
  return files;
}

async function getFileSize(filePath) {
  const stats = await stat(filePath);
  return stats.size;
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)}MB`;
}

async function optimizeImage(inputPath) {
  const dir = dirname(inputPath);
  const name = basename(inputPath, extname(inputPath));
  const outputPath = join(dir, `${name}.webp`);
  
  const originalSize = await getFileSize(inputPath);
  
  try {
    // Get image metadata to check dimensions
    const metadata = await sharp(inputPath).metadata();
    
    let pipeline = sharp(inputPath);
    
    // Resize if width exceeds MAX_WIDTH
    if (metadata.width && metadata.width > MAX_WIDTH) {
      pipeline = pipeline.resize(MAX_WIDTH, null, {
        withoutEnlargement: true,
        fit: 'inside'
      });
    }
    
    // Convert to WebP
    await pipeline
      .webp({ quality: WEBP_QUALITY })
      .toFile(outputPath);
    
    const newSize = await getFileSize(outputPath);
    
    return { original: originalSize, optimized: newSize };
  } catch (error) {
    console.error(`✗ Failed: ${inputPath}`);
    console.error(`  Error: ${error.message}`);
    return { original: originalSize, optimized: originalSize };
  }
}

async function main() {
  // Find all images in matchprojects folder
  const matchProjectsDir = join(publicDir, 'matchprojects');
  const images = await getFilesRecursively(matchProjectsDir);
  
  // Also check for bono.jpg in public root
  const bonoPath = join(publicDir, 'bono.jpg');
  try {
    await stat(bonoPath);
    images.push(bonoPath);
  } catch {
    // File doesn't exist
  }
  
  let totalOriginal = 0;
  let totalOptimized = 0;
  
  for (const imagePath of images) {
    const result = await optimizeImage(imagePath);
    totalOriginal += result.original;
    totalOptimized += result.optimized;
  }
}

main().catch(console.error);

