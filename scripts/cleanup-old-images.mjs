import { readdir, stat, unlink } from 'fs/promises';
import { join, extname, basename, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');
const publicDir = join(projectRoot, 'public');

// Extensions to remove (original files now that we have WebP)
const EXTENSIONS_TO_REMOVE = ['.jpg', '.jpeg', '.png', '.JPG', '.JPEG', '.PNG'];

async function getFilesRecursively(dir, files = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    
    if (entry.isDirectory()) {
      await getFilesRecursively(fullPath, files);
    } else if (EXTENSIONS_TO_REMOVE.includes(extname(entry.name))) {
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

async function main() {
  console.log('🗑️  Cleanup Old Image Files');
  console.log('============================');
  console.log('Removing original .jpg/.jpeg/.png files (WebP versions created)');
  console.log('');
  
  // Find all original images in matchprojects folder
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
  
  console.log(`Found ${images.length} original images to remove`);
  console.log('');
  
  let totalFreed = 0;
  
  for (const imagePath of images) {
    try {
      const size = await getFileSize(imagePath);
      await unlink(imagePath);
      totalFreed += size;
      console.log(`✓ Deleted: ${basename(imagePath)} (${formatSize(size)})`);
    } catch (error) {
      console.error(`✗ Failed to delete: ${imagePath}`);
      console.error(`  Error: ${error.message}`);
    }
  }
  
  console.log('');
  console.log('============================');
  console.log(`📊 Total space freed: ${formatSize(totalFreed)}`);
}

main().catch(console.error);

