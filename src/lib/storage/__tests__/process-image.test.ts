import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { processImageForUpload } from '../process-image';

vi.mock('server-only', () => ({}));

const createImage = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#888' } });

// Con sharp real: lo que importa es el archivo resultante, no las llamadas.
describe('processImageForUpload', () => {
  it('converts to webp and limits the longest side to 1600px', async () => {
    const buffer = await createImage(2400, 1200).jpeg().toBuffer();

    const result = await processImageForUpload({ buffer, filename: 'photo.jpg' });

    expect(result).toMatchObject({ filename: 'photo.webp', contentType: 'image/webp' });
    expect(await sharp(result.buffer).metadata()).toMatchObject({
      format: 'webp',
      width: 1600,
      height: 800,
    });
  });

  it('does not enlarge small images and honours maxWidth', async () => {
    const buffer = await createImage(300, 200).png().toBuffer();

    const original = await processImageForUpload({ buffer, filename: 'a.png' });
    const reduced = await processImageForUpload({ buffer, filename: 'a.png', maxWidth: 150 });

    expect((await sharp(original.buffer).metadata()).width).toBe(300);
    expect((await sharp(reduced.buffer).metadata()).width).toBe(150);
  });

  it('strips EXIF metadata and applies the orientation', async () => {
    const buffer = await createImage(300, 200)
      .withExif({ IFD0: { Copyright: 'privado' } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    expect((await sharp(buffer).metadata()).exif).toBeDefined();

    const result = await processImageForUpload({ buffer, filename: 'a.jpg' });
    const metadata = await sharp(result.buffer).metadata();

    expect(metadata.exif).toBeUndefined();
    expect(metadata).toMatchObject({ width: 200, height: 300 });
  });

  it('rejects formats outside the allowlist, whatever the declared name', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>');
    const gif = await createImage(10, 10).gif().toBuffer();

    for (const buffer of [svg, gif, Buffer.from('no soy una imagen')]) {
      await expect(processImageForUpload({ buffer, filename: 'a.jpg' })).rejects.toThrow(
        'No pudimos procesar la imagen'
      );
    }
  });

  it('rejects pixel bombs', async () => {
    const buffer = await createImage(8000, 7000).png().toBuffer();

    await expect(processImageForUpload({ buffer, filename: 'a.png' })).rejects.toThrow(
      'No pudimos procesar la imagen'
    );
  });

  it('sanitizes the filename', async () => {
    const buffer = await createImage(10, 10).jpeg().toBuffer();

    const result = await processImageForUpload({ buffer, filename: 'héllo wôrld!.v2.jpg' });

    expect(result.filename).toBe('h-llo-w-rld--v2.webp');
  });
});
