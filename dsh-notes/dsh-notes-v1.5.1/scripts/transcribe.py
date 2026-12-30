#!/usr/bin/env python3
"""Timestamped local transcription for dsh-notes (faster-whisper)."""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path


def emit(payload: dict) -> None:
    print(json.dumps(payload, ensure_ascii=False), flush=True)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--audio", required=True)
    parser.add_argument("--model", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--language", default="auto")
    parser.add_argument("--device", default="cpu")
    parser.add_argument("--compute-type", default="int8")
    parser.add_argument("--vad", action="store_true")
    args = parser.parse_args()

    try:
        from faster_whisper import WhisperModel
    except Exception as exc:  # pragma: no cover - environment-specific
        sys.stderr.write(f"无法导入 faster_whisper: {exc}\n")
        return 2

    emit({"type": "log", "text": "加载 Whisper 模型…"})
    threads = max(1, min(8, os.cpu_count() or 4))
    try:
        model = WhisperModel(
            args.model,
            device=args.device,
            compute_type=args.compute_type,
            cpu_threads=threads,
            num_workers=1,
        )
    except Exception as exc:
        sys.stderr.write(f"加载 Whisper 模型失败: {exc}\n")
        return 3

    language = None if str(args.language).lower() in ("auto", "", "none") else args.language
    emit({"type": "log", "text": "开始本地转写…"})
    try:
        segments_iter, info = model.transcribe(
            args.audio,
            language=language,
            beam_size=5,
            best_of=5,
            temperature=0.0,
            vad_filter=bool(args.vad),
            condition_on_previous_text=False,
            word_timestamps=False,
        )
        duration = float(getattr(info, "duration", 0.0) or 0.0)
        segments: list[dict] = []
        last_progress = -1.0
        for seg in segments_iter:
            text = str(seg.text or "").strip()
            if not text:
                continue
            start = float(seg.start or 0.0)
            end = float(seg.end or start)
            segments.append({"start": round(start, 2), "end": round(end, 2), "text": text})
            progress = min(1.0, end / duration) if duration > 0 else 0.0
            if progress - last_progress >= 0.015 or progress >= 1.0:
                last_progress = progress
                emit({"type": "progress", "progress": round(progress, 4), "text": text[:60]})
        payload = {
            "segments": segments,
            "language": getattr(info, "language", "") or (language or ""),
            "languageProbability": float(getattr(info, "language_probability", 0.0) or 0.0),
            "duration": round(duration, 2),
            "engine": "faster-whisper",
            "model": os.path.basename(args.model),
        }
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        tmp = str(args.out) + ".tmp"
        with open(tmp, "w", encoding="utf-8") as handle:
            json.dump(payload, handle, ensure_ascii=False, indent=2)
        os.replace(tmp, args.out)
        emit({"type": "done", "segments": len(segments), "duration": duration})
        return 0
    except Exception as exc:
        sys.stderr.write(f"转写失败: {exc}\n")
        return 4


if __name__ == "__main__":
    raise SystemExit(main())
