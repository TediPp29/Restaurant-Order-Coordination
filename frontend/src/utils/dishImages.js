export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_STORED_IMAGE_CHARS = 360_000;
export const ALLOWED_IMAGE_TYPES = Object.freeze(['image/jpeg', 'image/png', 'image/webp']);

export function validateDishImageFile(file) {
  if (!file) return 'Избери снимка.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'Избери JPG, PNG или WebP снимка.';
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_IMAGE_FILE_BYTES) {
    return 'Снимката трябва да е до 5 MB.';
  }
  return '';
}

// Подготовка на изображение за временното браузърно хранилище.
// За реален продукт: качване към backend файлово хранилище.
export function processDishImage(file) {
  const error = validateDishImageFile(file);
  if (error) return Promise.reject(new Error(error));

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Браузърът не успя да обработи снимката.');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        let data = '';
        for (const quality of [0.8, 0.65, 0.48]) {
          data = canvas.toDataURL('image/jpeg', quality);
          if (data.length <= MAX_STORED_IMAGE_CHARS) break;
        }
        if (data.length > MAX_STORED_IMAGE_CHARS) {
          throw new Error('Снимката остава твърде голяма. Избери по-малък файл.');
        }
        resolve(data);
      } catch (cause) {
        reject(cause);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Файлът не е валидна снимка.'));
    };
    img.src = url;
  });
}
