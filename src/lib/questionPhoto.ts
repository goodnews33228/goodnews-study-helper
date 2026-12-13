import { MAX_PHOTO_BYTES } from '../../shared/studyPhoto';

const MAX_SOURCE_BYTES = 30 * 1024 * 1024;

export async function prepareQuestionPhoto(file: File): Promise<string> {
  if (file.type && (!file.type.startsWith('image/') || file.type === 'image/svg+xml')) {
    throw new Error('Please choose a photo, such as a JPG, PNG, or WebP image.');
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('That photo is over 30 MB. Please take a new picture or choose a smaller one.');
  }

  const image = new Image();
  const objectUrl = URL.createObjectURL(file);
  try {
    image.src = objectUrl;
    await image.decode();
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not prepare the photo.');

    for (const [maxSide, quality] of [[2560, 0.9], [2560, 0.75], [1800, 0.82]]) {
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob?.type === 'image/jpeg' && blob.size <= MAX_PHOTO_BYTES) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        return dataUrl;
      }
    }
  } catch {
    throw new Error('This photo couldn’t be opened. Try taking a new picture or choosing a JPG, PNG, or WebP image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  throw new Error('That photo is too large to send. Try cropping it to just the question.');
}
