# Running smart select and person offline

Put these files in this folder and MOSH uses them instead of downloading:

- `vision_bundle.mjs` and the `wasm/` folder from the npm package `@mediapipe/tasks-vision` version 1.5.0
- `edgetam_S512_m2_fp16.task` from https://huggingface.co/litert-community/MediaPipe-MaskTracker-EdgeTAM
- `selfie_multiclass_256x256.tflite` from https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite

Smart select runs on WebGPU where the browser has it, otherwise on the processor.
