declare module "face-api.js" {
  export interface LoadableNet {
    loadFromUri(uri: string): Promise<void>;
  }

  export namespace nets {
    export const tinyFaceDetector: LoadableNet;
    export const faceExpressionNet: LoadableNet;
  }

  export class TinyFaceDetectorOptions {
    constructor();
  }

  export interface FaceExpressions {
    neutral: number;
    happy: number;
    sad: number;
    angry: number;
    fearful: number;
    disgusted: number;
    surprised: number;
  }

  export interface WithFaceExpressions {
    expressions: FaceExpressions;
  }

  export interface FaceDetectionTask {
    withFaceExpressions(): Promise<WithFaceExpressions | undefined>;
  }

  export function detectSingleFace(
    input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
    options: TinyFaceDetectorOptions,
  ): FaceDetectionTask;

  export function detectAllFaces(
    input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
    options: TinyFaceDetectorOptions,
  ): unknown;
}
