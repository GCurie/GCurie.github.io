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

// Returns mirrored pixel coordinates (plus visibility v, 0 to 1) for each of the 33 landmarks, or null if nobody is seen.
export function detect(now) {
  const r = landmarker.detectForVideo(video, now);
  if (!r.landmarks.length) return null;
  return r.landmarks[0].map((p) => ({ x: (1 - p.x) * C.W, y: p.y * C.H, v: p.visibility ?? 1 }));
}
