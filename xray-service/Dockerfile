FROM python:3.12-slim

WORKDIR /app

# CPU-only PyTorch first, so that torchxrayvision finds it already installed and does not pull the CUDA build.
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu "torch>=2.3,<3" "torchvision>=0.18,<1"
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py auth.py heatmap.py xray_model.py ./
RUN useradd --create-home app && chown -R app:app /app
USER app

# The weights (about 30 MB) are fetched while the image is built, so the running container never needs the network.
RUN python -c "import torchxrayvision as xrv; xrv.models.DenseNet(weights='densenet121-res224-all')"

EXPOSE 8003
# A container serving patient images never starts without its key (the compose file cannot require it for an optional profile).
CMD ["sh", "-c", "[ -n \"$XRAY_API_KEY\" ] || { echo 'XRAY_API_KEY is not set: refusing to start without it (see .env.example)' >&2; exit 1; }; exec uvicorn app:app --host 0.0.0.0 --port 8003"]
