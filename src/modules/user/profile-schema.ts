import { z } from 'zod';

export const MAX_AVATAR_DATA_URL_LENGTH = 450_000;

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

function isSafeAvatarValue(value: string): boolean {
  if (SAFE_DATA_IMAGE_RE.test(value)) {
    return value.length <= MAX_AVATAR_DATA_URL_LENGTH;
  }
  if (value.length > 500) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const updateUserAccountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(80, 'Máximo de 80 caracteres.'),
  image: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val) => {
      if (val === undefined || val === null || val === '') return null;
      return val;
    })
    .refine((val) => val === null || isSafeAvatarValue(val), {
      message:
        'Foto inválida. Use imagem PNG, JPEG ou WebP (até ~300 KB) ou URL HTTPS.',
    }),
});

export type UpdateUserAccountInput = z.infer<typeof updateUserAccountSchema>;
