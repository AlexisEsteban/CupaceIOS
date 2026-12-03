const SDK_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/vision_bundle.mjs';
const WASM_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';

let detectorPromise;

async function createDetector() {
  const { FilesetResolver, FaceDetector } = await import(SDK_URL);
  const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);
  const settings = {
    runningMode: 'IMAGE',
    minDetectionConfidence: 0.45,
  };

  try {
    return await FaceDetector.createFromOptions(vision, {
      ...settings,
      baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
    });
  } catch {
    return FaceDetector.createFromOptions(vision, {
      ...settings,
      baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
    });
  }
}

export async function detectFaceBounds(image) {
  detectorPromise ||= createDetector();
  try {
    const detector = await detectorPromise;
    const result = detector.detect(image);
    return (result.detections || []).map(detection => {
      const box = detection.boundingBox;
      return {
        x: box.originX,
        y: box.originY,
        width: box.width,
        height: box.height,
        score: detection.categories?.[0]?.score || 0,
      };
    });
  } catch (error) {
    detectorPromise = null;
    throw error;
  }
}
