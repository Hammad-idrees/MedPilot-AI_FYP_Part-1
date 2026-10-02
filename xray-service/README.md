# MedPilot X-ray screening service

Local service for **Module 6, FR2: highlight suspected abnormalities in X-ray images**. It scores a chest X-ray for 18 findings
(including pneumonia, nodule, cardiomegaly and effusion, the ones the project report names) and draws a Grad-CAM heat map
for one of them. It runs on CPU; no GPU or Colab is needed.

- **Model:** torchxrayvision DenseNet-121 (`densenet121-res224-all`), trained on several public chest X-ray datasets.
  The weights (about 30 MB) are downloaded while the Docker image is built.
- **Heat map:** Grad-CAM on the last convolutional layer, for the highest-scoring finding that has any positive evidence in the
  image (or the finding you ask for). The overlay is the square, centre-cropped image at 512 px. If nothing in the image raised any
  finding's score the map is blank and the response says so (`heatmap_blank`); a blank map does not mean the image is normal.
- **Research aid only.** The scores are the model's calibrated outputs (0.5 is its operating point), not the probability that a
  patient has the disease, and nothing was validated on local patients. The response always carries a disclaimer and the page shows it.
  The written findings still come from the external MedGemma service (`XRAY_AI_URL`); this service adds the scores and the map next to them.

## Run

```bash
docker compose --profile xray up --build        # needs XRAY_API_KEY in .env; the image is about 2 GB (PyTorch)
# and in .env:  XRAY_HEATMAP_URL=http://xray-service:8003
```

Without Docker (Python 3.12):

```bash
cd xray-service
pip install --index-url https://download.pytorch.org/whl/cpu "torch>=2.3,<3" "torchvision>=0.18,<1"
pip install -r requirements.txt
uvicorn app:app --port 8003
```

and set `XRAY_HEATMAP_URL=http://localhost:8003` (and `XRAY_HEATMAP_API_KEY`) in `backend/.env`.

## API

`POST /heatmap` (multipart: `file`, optional `finding`) returns `pathology_scores` (0 to 1), `top_findings`, `target`, `heatmap` (PNG data URL),
`heatmap_blank`, `model`, `disclaimer`, `elapsedMs`. Errors: `422` unreadable or too small image, `413` over 15 MB, `401` bad key.
`GET /health` is open. With `XRAY_API_KEY` set, `/heatmap` needs the header `X-Xray-Key` (constant-time comparison); with no key the
service is open and logs a warning, which is only acceptable on a developer's machine. The container refuses to start without a key.

The backend (`services/xrayHeatmapService.js`) checks every field of the answer before it reaches a browser and shows the scores as percentages.
If either this service or MedGemma is down the doctor still gets the other, with a plain warning.

## Tests

```bash
pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision && pip install -r requirements-dev.txt
python -m pytest -q          # the real-model tests are skipped when PyTorch is not installed
```

Measured on CPU in the container: about 2.4 s for a full analysis including Grad-CAM (the report's budget is 15 s).
