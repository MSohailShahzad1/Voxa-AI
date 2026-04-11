/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
const https = require("https");

const models = [
  "tiny_face_detector_model-weights_manifest.json",
  "tiny_face_detector_model-shard1",
  "face_expression_model-weights_manifest.json",
  "face_expression_model-shard1",
];

const modelPath = path.join(__dirname, "../public/models");

// Create models directory if it doesn't exist
if (!fs.existsSync(modelPath)) {
  fs.mkdirSync(modelPath, { recursive: true });
}

const baseUrl =
  "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";

models.forEach((model) => {
  const file = fs.createWriteStream(path.join(modelPath, model));
  https
    .get(`${baseUrl}/${model}`, (response) => {
      response.pipe(file);
      file.on("finish", () => {
        file.close();
        console.log(`Downloaded: ${model}`);
      });
    })
    .on("error", (err) => {
      console.error(`Error downloading ${model}:`, err.message);
    });
});
