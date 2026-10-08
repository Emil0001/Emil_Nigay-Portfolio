"""Extract the original project screenshots embedded in the supplied PDF."""
from pathlib import Path
from pypdf import PdfReader

source = Path(r'C:\Users\G_028\Downloads\Telegram Desktop\preview.pdf')
output = Path(__file__).resolve().parents[1] / 'public' / 'projects'
output.mkdir(parents=True, exist_ok=True)
reader = PdfReader(source)
for page_index, prefix in [(2, 'fineteacher'), (3, 'fineteacher-more'), (4, 'wiki-security'), (5, 'glotr')]:
    images = sorted(reader.pages[page_index].images, key=lambda item: item.image.width * item.image.height, reverse=True)
    for i, item in enumerate(images):
        im = item.image
        if im.width < 400 or im.height < 200:
            continue
        dest = output / f'{prefix}-{i + 1}.webp'
        im.convert('RGB').save(dest, 'WEBP', quality=90)
        print(dest.name, im.size)
