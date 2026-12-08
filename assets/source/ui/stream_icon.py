"""Generate the original Ruscello app icon using only Python's standard library."""
from pathlib import Path
from math import sin
from struct import pack
from zlib import compress, crc32

root = Path(__file__).resolve().parents[3]
output = root / 'apps/web/public/icons'

def chunk(tag, data):
    return pack('>I', len(data)) + tag + data + pack('>I', crc32(tag + data))

for size in (192, 512):
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            fx, fy = (x + .5) / size, (y + .5) / size
            center = .50 + .14 * sin(fy * 7 - 1)
            distance = abs(fx - center)
            color = (24, 60, 54)
            if distance < .075 + .03 * fy:
                color = (108, 222, 200) if fx < center else (54, 171, 165)
            elif (fx - .74)**2 + (fy - .24)**2 < .056**2:
                color = (248, 219, 154)
            rows.extend(color)
    header = pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header)
    png += chunk(b'IDAT', compress(rows, 9)) + chunk(b'IEND', b'')
    (output / f'stream-{size}.png').write_bytes(png)
