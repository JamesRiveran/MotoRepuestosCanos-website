import {
  removeBackground as removeBackgroundPixels,
  toLab,
  WORK_MAX_SIDE,
  type BackgroundOptions,
  type Pixels,
} from '../model';
import type { BackgroundJob } from './background.worker';
import type { LoadedImage } from './load-image';
import { pixelsToImage, readPixels } from './read-pixels';

function inWorker(job: BackgroundJob): Promise<Pixels> {
  if (typeof Worker === 'undefined') {
    return Promise.resolve(
      removeBackgroundPixels(job.pixels, toLab(job.pixels), job.options).pixels,
    );
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./background.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<Pixels>) => {
      worker.terminate();
      resolve(event.data);
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message));
    };
    worker.postMessage(job, [job.pixels.data.buffer]);
  });
}

/**
 * Quita el fondo de la foto a 2048 px como máximo (se ve nítida aunque se acerque al encuadrar) y
 * la devuelve como una foto nueva con transparencia.
 */
export async function removeImageBackground(
  image: LoadedImage,
  options: BackgroundOptions,
): Promise<LoadedImage> {
  const pixels = readPixels(image, WORK_MAX_SIDE);
  const result = await inWorker({ pixels, options });
  return pixelsToImage(result, image.name);
}
