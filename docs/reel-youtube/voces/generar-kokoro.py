"""Muestras locales de las tres voces españolas de Kokoro. No modifica el reel."""
from pathlib import Path
import json
import subprocess
import time

import onnxruntime as ort
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent
TEXT = (
    "Tu próxima idea merece algo mejor que una simple captura. "
    "Conoce Tomixel. "
    "Graba tu pantalla, tu cámara y tu voz, desde una sola aplicación."
)
FFMPEG = ROOT.parents[2] / "node_modules" / "ffmpeg-static" / "ffmpeg.exe"
options = ort.SessionOptions()
options.intra_op_num_threads = 4
session = ort.InferenceSession(
    str(ROOT / "models/kokoro-v1.0.onnx"),
    sess_options=options,
    providers=["CPUExecutionProvider"],
)
kokoro = Kokoro.from_session(session, str(ROOT / "models/voices-v1.0.bin"))
voices = kokoro.get_voices()
report = {"text": TEXT, "language": "es", "samples": []}
for voice in ("ef_dora", "em_alex", "em_santa"):
    if voice not in voices:
        raise RuntimeError(f"Voz no disponible: {voice}")
    start = time.perf_counter()
    audio, sr = kokoro.create(TEXT, voice=voice, speed=1.0, lang="es")
    wav = ROOT / f"kokoro-{voice}.wav"
    mp3 = wav.with_suffix(".mp3")
    sf.write(wav, audio, sr)
    subprocess.run([
        str(FFMPEG), "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(wav), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-c:a", "libmp3lame", "-q:a", "2", str(mp3),
    ], check=True)
    entry = {"voice": voice, "seconds": len(audio) / sr,
             "sample_rate": sr, "generation_seconds": time.perf_counter() - start,
             "mp3": mp3.name}
    report["samples"].append(entry)
    print(json.dumps(entry), flush=True)
(ROOT / "kokoro-resultados.json").write_text(
    json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
)
