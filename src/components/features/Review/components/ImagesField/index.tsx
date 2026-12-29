import Image from 'next/image';
import type { ReactNode } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { FormLabel } from '@/components/common/Form/FormLabel';
import { MAX_IMAGES_PER_REVIEW } from '@/constants/review-images.constants';
import { cn } from '@/lib/utils/cn';
import { FilePreview } from './FilePreview';
import { useImagesField } from './hooks';
import type { ImagesFieldProps } from './types';

interface ThumbnailProps {
  children: ReactNode;
  removeLabel: string;
  onRemove: () => void;
}

const Thumbnail = ({ children, removeLabel, onRemove }: ThumbnailProps) => (
  <li className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
    {children}
    <button
      type="button"
      onClick={onRemove}
      aria-label={removeLabel}
      className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black focus:outline-none focus:ring-4 focus:ring-ring/50"
    >
      <X className="size-4" aria-hidden />
    </button>
  </li>
);

/** Selector de fotos de la reseña: agrega nuevas y quita nuevas o ya publicadas. */
export const ImagesField = (props: ImagesFieldProps) => {
  const {
    getRootProps,
    getInputProps,
    isDragActive,
    images,
    visibleExistingImages,
    total,
    isDisabled,
    removeNewImage,
    removeExistingImage,
  } = useImagesField(props);
  const { isPreparing, isSaving } = props;
  const error = props.form.formState.errors.images;

  const getPrompt = () => {
    if (isSaving) return 'Guardando la reseña...';
    if (isPreparing) return 'Preparando fotos...';
    if (isDisabled) return `Llegaste al máximo de ${MAX_IMAGES_PER_REVIEW} fotos`;
    return 'Elegí fotos o arrastralas acá';
  };

  return (
    <div className="space-y-2">
      <FormLabel htmlFor="review-images" label={`Fotos (${total}/${MAX_IMAGES_PER_REVIEW})`} />
      <div
        {...getRootProps({
          role: 'button',
          // react-dropzone lo quita al deshabilitarse y se perdería el foco del teclado.
          tabIndex: 0,
          'aria-label': 'Agregar fotos',
          'aria-describedby': 'review-images-help',
          'aria-disabled': isDisabled,
          className: cn(
            'flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border p-6 text-center transition-colors focus:outline-none focus:ring-4 focus:ring-ring/30',
            isDragActive && 'border-primary bg-accent',
            isDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-accent'
          ),
        })}
      >
        <input {...getInputProps({ id: 'review-images' })} />
        <ImagePlus className="size-8 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">{getPrompt()}</p>
      </div>
      {/* Fuera del botón: su aria-label oculta el contenido a los lectores de pantalla. */}
      <p role="status" className="sr-only">
        {isDisabled ? getPrompt() : `${total} de ${MAX_IMAGES_PER_REVIEW} fotos`}
      </p>
      <p id="review-images-help" className="text-sm text-muted-foreground">
        JPG, PNG o WebP de hasta 15 MB. Las fotos son públicas: evitá mostrar personas, documentos o
        el número de tu apartamento.
      </p>
      {error?.message ? (
        <p role="alert" className="text-red-500 text-sm">
          {error.message}
        </p>
      ) : null}

      {total > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5" aria-label="Fotos de la reseña">
          {visibleExistingImages.map((image, index) => (
            <Thumbnail
              key={image.id}
              removeLabel={`Quitar foto publicada ${index + 1}`}
              onRemove={() => removeExistingImage(image.id)}
            >
              <Image
                src={image.url}
                alt={`Foto publicada ${index + 1}`}
                fill
                unoptimized
                className="object-cover"
              />
            </Thumbnail>
          ))}
          {images.map((file, index) => (
            <Thumbnail
              key={`${file.name}-${file.lastModified}-${file.size}`}
              removeLabel={`Quitar foto nueva ${index + 1}`}
              onRemove={() => removeNewImage(index)}
            >
              <FilePreview file={file} alt={`Foto nueva ${index + 1}`} />
            </Thumbnail>
          ))}
        </ul>
      ) : null}
    </div>
  );
};
