#!/usr/bin/env python3
"""Extract exact-time frames from a local video using PyAV (bundled with faster-whisper)."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--video", required=True)
    parser.add_argument("--times", required=True)
    parser.add_argument("--out-dir", required=True)
    parser.add_argument("--max-width", type=int, default=1600)
    args = parser.parse_args()

    import av
    from PIL import Image

    times = sorted({max(0.0, float(t)) for t in json.loads(args.times)})
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    frames = []
    for i, target in enumerate(times):
        container = av.open(args.video)
        try:
            stream = container.streams.video[0]
            stream.thread_type = "AUTO"
            container.seek(int(target * 1_000_000), backward=True, any_frame=False)
            best = None
            best_delta = float("inf")
            for frame in container.decode(video=0):
                t = float(frame.time) if frame.time is not None else None
                if t is None:
                    continue
                delta = abs(t - target)
                if delta < best_delta:
                    best = frame
                    best_delta = delta
                if t >= target - 0.02:
                    break
                if best is not None and t > target + 1.0:
                    break
            if best is None:
                continue
            image = best.to_image()
            if image.width > args.max_width:
                ratio = args.max_width / float(image.width)
                image = image.resize((args.max_width, max(1, int(image.height * ratio))), Image.Resampling.LANCZOS)
            filename = f"frame-{i + 1:02d}-{int(round(target))}s.jpg"
            dest = out_dir / filename
            image.convert("RGB").save(dest, "JPEG", quality=86, optimize=True)
            frames.append({
                "path": str(dest),
                "requestedTime": target,
                "actualTime": round(float(best.time or target), 3),
                "width": image.width,
                "height": image.height,
            })
        finally:
            container.close()
    payload = {"frames": frames}
    with open(out_dir / "frames.json", "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
    return 0 if frames else 5


if __name__ == "__main__":
    raise SystemExit(main())
