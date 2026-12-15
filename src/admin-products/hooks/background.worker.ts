/// <reference lib="webworker" />
import { removeBackground, toLab, type BackgroundOptions, type Pixels } from '../model/background';

/** Quita el fondo de la foto completa fuera del hilo principal (la pantalla no se congela). */
export type BackgroundJob = { pixels: Pixels; options: BackgroundOptions };

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.onmessage = (event: MessageEvent<BackgroundJob>) => {
  const { pixels, options } = event.data;
  const result = removeBackground(pixels, toLab(pixels), options).pixels;
  scope.postMessage(result, [result.data.buffer]);
};
