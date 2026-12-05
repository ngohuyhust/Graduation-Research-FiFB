import sys

from PIL import Image, ImageSequence


def convert(source, destination):
    with Image.open(source, formats=["GIF"]) as gif:
        source_loop = gif.info.get("loop")
        # GIF counts repeats after the first play. WebP counts total plays.
        loop = 0 if source_loop == 0 else (source_loop or 0) + 1
        frames, durations = [], []
        previous_pixels = None
        for frame in ImageSequence.Iterator(gif):
            image = frame.convert("RGBA")
            pixels = image.tobytes()
            duration = frame.info.get("duration", 0)
            if pixels == previous_pixels:
                durations[-1] += duration
            else:
                frames.append(image)
                durations.append(duration)
                previous_pixels = pixels

    if len(frames) == 1:
        frames[0].save(destination, format="WEBP", quality=82, method=6)
        return

    for lossless in (False, True):
        frames[0].save(
            destination, format="WEBP", save_all=True, append_images=frames[1:],
            duration=durations, loop=loop, quality=82, method=6, lossless=lossless,
        )
        with Image.open(destination, formats=["WEBP"]) as webp:
            if webp.n_frames != len(durations) or webp.info.get("loop") != loop:
                continue
            converted_durations = []
            for frame in ImageSequence.Iterator(webp):
                frame.load()
                converted_durations.append(frame.info["duration"])
            if converted_durations == durations:
                return
    raise ValueError("WebP did not preserve the animation timing and loop.")


if __name__ == "__main__":
    convert(sys.argv[1], sys.argv[2])
