export interface CompressResult {
  dataUrl: string;
  sizeKB: number;
  width: number;
  height: number;
  originalSizeKB: number;
  compressionRatio: number;
}

/**
 * High-performance client-side image compression using HTML5 Canvas API
 * Target: <250KB in under 1.5 seconds on mobile devices
 */
export async function compressImage(
  file: File,
  onProgress?: (message: string) => void
): Promise<CompressResult> {
  const originalSizeKB = Math.round(file.size / 1024);
  onProgress?.('Reading camera photo...');

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));

    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to parse image data'));

      img.onload = () => {
        onProgress?.('Resizing to 1200px target...');
        const MAX_DIM = 1200;
        let { width, height } = img;

        if (width > MAX_DIM || height > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: false });

        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }

        onProgress?.('Compressing JPEG payload (<250KB target)...');
        // High quality bicubic interpolation
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Quality set to 0.76 for optimal balance of sharp clarity and <250KB footprint
        const quality = 0.76;
        const dataUrl = canvas.toDataURL('image/jpeg', quality);

        // Calculate approximate byte size from base64 string
        const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
        const compressedBytes = (base64Length * 3) / 4;
        const sizeKB = Math.round(compressedBytes / 1024);
        const compressionRatio = Math.round((1 - sizeKB / (originalSizeKB || 1)) * 100);

        onProgress?.(`Done (${sizeKB} KB compressed)`);

        resolve({
          dataUrl,
          sizeKB,
          width,
          height,
          originalSizeKB,
          compressionRatio: Math.max(0, compressionRatio),
        });
      };

      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
}
