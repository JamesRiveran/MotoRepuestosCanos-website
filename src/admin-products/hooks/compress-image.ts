import { IMAGE_MAX_BYTES, IMAGE_MAX_SIDE } from '../model';

/**
 * Reduce una foto que pesa más de 2 MB: la redimensiona (lado mayor 1600 px) y la guarda como WebP,
 * bajando la calidad hasta que quepa. Devuelve null si no lo logra.
 */
export async function compressImage(file: Blob): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality),
    );
    if (blob && blob.type === 'image/webp' && blob.size <= IMAGE_MAX_BYTES) return blob;
  }
  return null;
}
