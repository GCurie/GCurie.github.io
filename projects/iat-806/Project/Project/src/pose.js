import { PoseLandmarker, FilesetResolver } from
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm";
import * as C from "./config.js";

let landmarker, video;

export async function initPose() {
  video = document.getElementById("video");
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );
  landmarker = await PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numPoses: 1,
  });
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
  video.srcObject = stream;
  await video.play();
}

let lastVideoTime = -1, lastDetectAt = -1e9, lastPts = null, fresh = false;
// True when the last detect() call analysed a NEW camera frame (the camera is ~30fps, the game ~60fps).
export const isFresh = () => fresh;

// Returns mirrored pixel coordinates (plus visibility v, 0 to 1) for each of the 33 landmarks, or null if nobody is seen.
// On loop ticks where the camera has no new frame it returns the previous result instead of re-analysing.
export function detect(now) {
  if (video.currentTime === lastVideoTime && now - lastDetectAt < 100) { fresh = false; return lastPts; }
  lastVideoTime = video.currentTime; lastDetectAt = now; fresh = true;
  const r = landmarker.detectForVideo(video, now);
  lastPts = r.landmarks.length
    ? r.landmarks[0].map((p) => ({ x: (1 - p.x) * C.W, y: p.y * C.H, v: p.visibility ?? 1 }))
    : null;
  return lastPts;
}
