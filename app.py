import os
import base64
import json
import re
from flask import Flask, request, jsonify, render_template
from dotenv import load_dotenv
from werkzeug.utils import secure_filename
from PIL import Image
from groq import Groq

load_dotenv()

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024
app.secret_key = os.urandom(24)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# ── Groq client ──
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))

PROMPT = """You are Genesis AI, an elite dermatological analysis system.
Analyze this skin image and detect the PRIMARY condition from ONLY this list:
- Acne
- Dark Circles
- Dry Skin
- Eye Bags
- Normal Skin
- Oily Skin
- Pimple

Respond with ONLY valid JSON, no markdown, no code fences, no extra text:

{
  "condition": "exact condition name from the list",
  "confidence": 82,
  "severity": "Mild",
  "description": "A professional 2-sentence clinical description of what you observe.",
  "secondary_findings": ["finding 1", "finding 2"],
  "treatment_protocol": {
    "immediate": ["Daily step 1", "Daily step 2", "Daily step 3"],
    "weekly": ["Weekly step 1", "Weekly step 2"],
    "lifestyle": ["Tip 1", "Tip 2", "Tip 3"],
    "ingredients_to_use": ["Ingredient 1", "Ingredient 2", "Ingredient 3"],
    "ingredients_to_avoid": ["Avoid 1", "Avoid 2"]
  },
  "recommended_products": ["Product 1", "Product 2", "Product 3"],
  "see_dermatologist": false
}"""


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def encode_image(image_path):
    ext = image_path.rsplit('.', 1)[1].lower()
    mime_map = {'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png', 'webp': 'image/webp'}
    mime = mime_map.get(ext, 'image/jpeg')
    with open(image_path, 'rb') as f:
        b64 = base64.b64encode(f.read()).decode('utf-8')
    return b64, mime


def parse_json(raw):
    raw = raw.strip()
    raw = re.sub(r'^```(?:json)?\s*', '', raw)
    raw = re.sub(r'\s*```$', '', raw)
    return json.loads(raw.strip())


def analyze_with_groq(image_path):
    b64, mime = encode_image(image_path)

    # Try vision-capable models in order — if one is rate-limited, try next
    models = [
        "meta-llama/llama-4-scout-17b-16e-instruct",
        "meta-llama/llama-4-maverick-17b-128e-instruct",
    ]

    last_error = None
    for model in models:
        try:
            response = groq_client.chat.completions.create(
                model=model,
                max_tokens=1200,
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:{mime};base64,{b64}"
                                }
                            },
                            {
                                "type": "text",
                                "text": PROMPT
                            }
                        ]
                    }
                ]
            )
            raw = response.choices[0].message.content
            return parse_json(raw)
        except Exception as e:
            last_error = e
            # If rate limited, try next model
            if "429" in str(e) or "rate" in str(e).lower():
                continue
            raise e

    raise last_error


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/analyze', methods=['POST'])
def analyze():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    if not allowed_file(file.filename):
        return jsonify({'error': 'Invalid file type. Use PNG, JPG, or WEBP.'}), 400

    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    # Optimise image size
    try:
        with Image.open(filepath) as img:
            if img.mode in ('RGBA', 'P'):
                img = img.convert('RGB')
            img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
            img.save(filepath, quality=85, optimize=True)
    except Exception:
        pass

    try:
        result = analyze_with_groq(filepath)
        if os.path.exists(filepath):
            os.remove(filepath)
        return jsonify({'success': True, 'result': result})

    except json.JSONDecodeError:
        if os.path.exists(filepath):
            os.remove(filepath)
        return jsonify({'error': 'AI response could not be parsed. Please try again.'}), 500

    except Exception as e:
        if os.path.exists(filepath):
            os.remove(filepath)
        err = str(e)
        if '429' in err or 'rate' in err.lower() or 'quota' in err.lower():
            return jsonify({
                'error': 'Rate limit reached. Please wait a minute and try again. Groq free tier allows ~30 requests/minute.'
            }), 429
        return jsonify({'error': f'Analysis failed: {err}'}), 500


@app.route('/health')
def health():
    return jsonify({'status': 'Genesis Pro running', 'ai': 'Groq (Llama 4 Vision) — Free'})


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)