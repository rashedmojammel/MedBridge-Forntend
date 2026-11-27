'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { useTranslations } from 'next-intl';
import api, { apiError, unwrap } from '@/lib/api'; // adjust if your axios instance is exported under another name

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

interface Props {
  /** Current image URL ('' when none). */
  value: string;
  onChange: (url: string) => void;
  /** Lets the parent disable its Save button while a file is in flight. */
  onUploadingChange?: (uploading: boolean) => void;
  label: string;
  alt?: string;
  endpoint?: string;
  maxBytes?: number;
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ImageUpload({
  value,
  onChange,
  onUploadingChange,
  label,
  alt = '',
  endpoint = '/medicines/image',
  maxBytes = 2 * 1024 * 1024,
}: Props) {
  const t = useTranslations('medicines');
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ name: string; size: number } | null>(null);
  const [error, setError] = useState('');

  const uploading = progress !== null;

  useEffect(() => {
    onUploadingChange?.(uploading);
  }, [uploading, onUploadingChange]);

  // free the temporary blob URL when it is replaced or the component unmounts
  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const upload = async (file: File) => {
    setError('');
    if (!ACCEPTED.includes(file.type)) return setError(t('imageNotImage'));
    if (file.size > maxBytes) return setError(t('imageTooBig'));

    setLocalPreview(URL.createObjectURL(file));
    setMeta({ name: file.name, size: file.size });
    setProgress(0);
    try {
      const body = new FormData();
      body.append('file', file);
      const { url } = unwrap<{ url: string }>(
        await api.post<{ data: { url: string } }>(endpoint, body, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (e) =>
            setProgress(Math.round((e.loaded * 100) / (e.total || file.size))),
        }),
      );
      onChange(url);
    } catch (err) {
      setError(apiError(err, t('imageUploadFailed')));
      setMeta(null);
    } finally {
      setProgress(null);
      setLocalPreview(null);
    }
  };

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void upload(file);
  };

  const remove = () => {
    onChange('');
    setMeta(null);
    setError('');
  };

  const src = localPreview ?? value;

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(',')}
        className="hidden"
        aria-label={label}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = ''; // allows re-picking the same file after removing it
        }}
      />

      {!src ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-8 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 ${
            dragging
              ? 'border-blue-500 bg-blue-50'
              : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100'
          }`}
        >
          <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
            <UploadCloud className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-sm font-medium text-slate-700">{t('dropTitle')}</p>
          <p className="text-xs text-slate-500">{t('dropBrowse')}</p>
          <p className="mt-1 text-xs text-slate-400">{t('imageHint')}</p>
        </div>
      ) : (
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} className="h-full w-full object-cover" />
            {uploading && <div className="absolute inset-0 bg-white/50" />}
          </div>

          <div className="min-w-0 flex-1">
            {meta && (
              <p className="truncate text-sm font-medium text-slate-800">{meta.name}</p>
            )}
            {meta && <p className="text-xs text-slate-500">{formatSize(meta.size)}</p>}

            {uploading ? (
              <div className="mt-2" aria-live="polite">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {progress === 100 ? t('processing') : `${t('uploading')} ${progress}%`}
                </p>
              </div>
            ) : (
              <>
                <p className="mt-1 flex items-center gap-1 text-xs text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                  {t('uploaded')}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                    {t('replaceImage')}
                  </button>
                  <button
                    type="button"
                    onClick={remove}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    {t('removeImage')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}