import { useRef, type ChangeEvent } from 'react';
import { Camera, ImagePlus, X } from 'lucide-react';

interface QuestionPhotoPickerProps {
  photo: string | null;
  isBusy: boolean;
  status: string;
  onPick: (file: File) => void;
  onRemove: () => void;
}

const pickerButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60';

export function QuestionPhotoPicker({ photo, isBusy, status, onPick, onRemove }: QuestionPhotoPickerProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const uploadButton = useRef<HTMLButtonElement>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) onPick(file);
  };

  return (
    <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 sm:p-4">
      <input ref={fileInput} type="file" accept="image/*" onChange={handleChange} hidden />
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" onChange={handleChange} hidden />
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button
          ref={uploadButton}
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={isBusy}
          className={`${pickerButton} cursor-pointer border-blue-200 bg-white text-blue-800 hover:bg-blue-100`}
        >
          <ImagePlus className="h-5 w-5 shrink-0" aria-hidden="true" />
          {photo ? 'Choose Another Picture' : 'Upload Picture of Question'}
        </button>
        <button
          type="button"
          onClick={() => cameraInput.current?.click()}
          disabled={isBusy}
          className={`${pickerButton} cursor-pointer border-transparent text-blue-800 hover:bg-blue-100`}
        >
          <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
          Take a Photo
        </button>
      </div>
      <p className="mt-2 text-sm leading-snug text-slate-600">
        Include one clear question. Gemini reads it as soon as you add a picture.
      </p>
      {photo && (
        <figure className="mt-3 overflow-hidden rounded-xl border border-blue-100 bg-white">
          <img src={photo} alt="Your uploaded homework question" className="max-h-[min(50svh,26rem)] w-full bg-slate-100 object-contain" />
          <figcaption className="flex items-center justify-between gap-2 pl-3 text-sm font-medium text-slate-600">
            Your question photo
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                onRemove();
                uploadButton.current?.focus();
              }}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-3 font-semibold hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Remove
            </button>
          </figcaption>
        </figure>
      )}
      <p role="status" className={status ? 'mt-3 text-sm font-semibold text-blue-800' : 'sr-only'}>{status}</p>
    </div>
  );
}
