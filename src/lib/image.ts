/**
 * Resizes and compresses an image file to ensure it easily fits within Firestore's 1MB limit.
 */
export function compressImage(
  file: File,
  maxWidth: number,
  maxHeight: number,
  callback: (base64: string) => void,
  onError?: (err: string) => void
) {
  if (!file.type.startsWith('image/')) {
    onError?.('Por favor selecciona un archivo de imagen válido.');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    if (e.target?.result && typeof e.target.result === 'string') {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Scale maintaining aspect ratio
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Compress quality to 75% JPEG
            const compressedBase64 = canvas.toDataURL('image/jpeg', 0.75);
            callback(compressedBase64);
          } else {
            // Fallback
            callback(e.target?.result as string);
          }
        } catch (err) {
          console.error('Error compressing image on canvas:', err);
          callback(e.target?.result as string); // Fallback to raw on any canvas error
        }
      };
      img.onerror = () => {
        onError?.('Error al cargar la imagen.');
      };
      img.src = e.target.result;
    }
  };
  reader.onerror = () => {
    onError?.('Error al leer el archivo.');
  };
  reader.readAsDataURL(file);
}
