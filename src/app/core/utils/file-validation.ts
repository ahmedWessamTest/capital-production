/** Private-upload contract: JPEG, PNG, GIF, PDF only, max 2 MB. */
export const UPLOAD_MAX_BYTES = 2 * 1024 * 1024;
export const UPLOAD_ALLOWED_MIME = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'application/pdf',
] as const;
export const UPLOAD_ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'pdf'] as const;
/** Value for the `accept` attribute of upload inputs. */
export const UPLOAD_ACCEPT = '.jpg,.jpeg,.png,.gif,.pdf';

export type UploadValidationError = 'type' | 'size';

/** Client-side pre-check only; the backend remains the source of truth. */
export function validateUploadFile(file: File): UploadValidationError | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mimeOk = (UPLOAD_ALLOWED_MIME as readonly string[]).includes(file.type);
  const extOk = (UPLOAD_ALLOWED_EXTENSIONS as readonly string[]).includes(ext);
  if (!mimeOk || !extOk) return 'type';
  if (file.size > UPLOAD_MAX_BYTES) return 'size';
  return null;
}

/** Translation key for a validation error. */
export function uploadErrorKey(error: UploadValidationError): string {
  return error === 'type'
    ? 'pages.file-validation.invalid-type'
    : 'pages.file-validation.too-large';
}
