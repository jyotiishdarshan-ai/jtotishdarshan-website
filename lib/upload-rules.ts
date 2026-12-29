/** Shared by the upload field, the signing endpoint and the check after upload. */
export const UPLOAD_RULES = {
  image: { label: "JPG, PNG, WebP, AVIF or SVG up to 8 MB", formats: ["jpg", "jpeg", "png", "webp", "avif", "svg", "ico"], accept: "image/jpeg,image/png,image/webp,image/avif,image/svg+xml,image/x-icon", maxBytes: 8 * 1024 * 1024, resourceType: "image" },
  video: { label: "MP4, WebM or MOV up to 100 MB", formats: ["mp4", "webm", "mov"], accept: "video/mp4,video/webm,video/quicktime", maxBytes: 100 * 1024 * 1024, resourceType: "video" },
  pdf: { label: "PDF up to 20 MB", formats: ["pdf"], accept: "application/pdf", maxBytes: 20 * 1024 * 1024, resourceType: "image" },
} as const;

export type UploadKind = keyof typeof UPLOAD_RULES;
export const UPLOAD_KINDS = Object.keys(UPLOAD_RULES) as [UploadKind, ...UploadKind[]];

/** Larger pictures are converted in the browser before the upload, and the server refuses any that are still above this. */
export const MAX_SAVED_IMAGE_BYTES = 500_000;

/** The picture of a UPI payment that a student may attach. */
export const SCREENSHOT_RULE = { label: "JPG, PNG or WebP up to 5 MB", formats: ["jpg", "jpeg", "png", "webp"], accept: "image/jpeg,image/png,image/webp", maxBytes: 5 * 1024 * 1024 } as const;
