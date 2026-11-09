"""Optional PaddleOCR-VL document-model adapter.

The Transformers runtime is imported only when the vision model is selected so
the existing PP-OCRv4 installation remains usable as a standalone fallback.
"""

import html
import re
import threading

_model = None
_processor = None
_load_lock = threading.Lock()


def get_vision_model(model_id="PaddlePaddle/PaddleOCR-VL-1.6"):
    """Load the document VLM once, on CPU, without requiring GPU-specific wheels."""
    global _model, _processor
    if _model is not None:
        return _model, _processor

    with _load_lock:
        if _model is not None:
            return _model, _processor

        import torch
        from transformers import AutoModelForImageTextToText, AutoProcessor

        processor = AutoProcessor.from_pretrained(model_id)
        model = AutoModelForImageTextToText.from_pretrained(
            model_id,
            torch_dtype=torch.float32,
            low_cpu_mem_usage=True,
        )
        model.to("cpu")
        model.eval()
        _processor, _model = processor, model

    return _model, _processor


def _plain_lines(text):
    """Convert model HTML/Markdown to table rows while retaining row boundaries."""
    text = html.unescape(str(text or ""))
    text = re.sub(r"(?i)<br\s*/?>", "\n", text)
    text = re.sub(r"(?i)</tr\s*>", "\n", text)
    text = re.sub(r"(?i)</t[dh]\s*>", " | ", text)
    text = re.sub(r"<[^>]*>", " ", text)

    lines = []
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        if re.fullmatch(r"[\s|:\-+_=]+", line):
            continue
        line = line.strip("|").replace("|", " ")
        line = re.sub(r"!\[[^\]]*]\([^)]*\)", " ", line)
        line = re.sub(r"`{1,3}", "", line)
        line = re.sub(r"\s+", " ", line).strip(" -*")
        if line:
            lines.append(line)
    return lines


def text_to_words(text):
    """Adapt recognized text lines to the existing positioned-word parser.

    The model does not expose a calibrated token confidence in this path. Its
    words intentionally omit `conf` rather than inventing a confidence score.
    """
    words = []
    for row_index, line in enumerate(_plain_lines(text)):
        y = float(row_index * 30)
        x = 0.0
        for token in line.split():
            width = max(8.0, float(len(token) * 8))
            words.append({
                "text": token,
                "box": [[x, y], [x + width, y], [x + width, y + 18], [x, y + 18]],
            })
            x += width + 6
    return words


def recognize_image(image, model_id="PaddlePaddle/PaddleOCR-VL-1.6", max_new_tokens=2048):
    """Run document OCR on an RGB PIL image and return its recognized text."""
    import torch

    model, processor = get_vision_model(model_id)
    messages = [{
        "role": "user",
        "content": [
            {"type": "image", "image": image},
            {"type": "text", "text": "OCR:"},
        ],
    }]
    inputs = processor.apply_chat_template(
        messages,
        add_generation_prompt=True,
        tokenize=True,
        return_dict=True,
        return_tensors="pt",
        images_kwargs={
            "size": {
                "shortest_edge": processor.image_processor.min_pixels,
                "longest_edge": 1280 * 28 * 28,
            },
        },
    )
    inputs = inputs.to("cpu")
    with torch.inference_mode():
        output = model.generate(**inputs, max_new_tokens=max_new_tokens)
    generated = output[0][inputs["input_ids"].shape[-1]:]
    return processor.decode(generated, skip_special_tokens=True)
