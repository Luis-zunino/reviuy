import { useEffect, useRef } from 'react';

interface FilePreviewProps {
  file: File;
  alt: string;
}

/** Vista previa de un archivo local. Libera la URL temporal al desmontarse. */
export const FilePreview = ({ file, alt }: FilePreviewProps) => {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (imageRef.current) imageRef.current.src = url;

    return () => URL.revokeObjectURL(url);
  }, [file]);

  // eslint-disable-next-line @next/next/no-img-element -- blob local: next/image no lo optimiza
  return <img ref={imageRef} alt={alt} className="size-full object-cover" />;
};
