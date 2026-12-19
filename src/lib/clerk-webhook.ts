import { Webhook } from 'svix';
import { z } from 'zod';

const clerkEmailAddressSchema = z.object({
  id: z.string().min(1),
  email_address: z.string().email(),
  verification: z
    .object({
      status: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

export const clerkWebhookUserSchema = z.object({
  id: z.string().min(1),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  username: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  primary_email_address_id: z.string().nullable().optional(),
  email_addresses: z.array(clerkEmailAddressSchema).default([]),
});

export const clerkWebhookDeletedSchema = z.object({
  id: z.string().min(1).optional(),
  deleted: z.boolean().optional(),
});

export const clerkWebhookEnvelopeSchema = z.object({
  type: z.string().min(1),
  data: z.record(z.string(), z.unknown()),
});

export type ClerkWebhookUser = z.infer<typeof clerkWebhookUserSchema>;

export interface ClerkUserProfile {
  clerkId: string;
  email: string;
  emailVerified: boolean;
  name: string;
  image: string | null;
}

export interface SvixHeaders {
  svixId: string | null;
  svixTimestamp: string | null;
  svixSignature: string | null;
}

export type ParsedClerkWebhookEvent =
  | { type: 'user.created' | 'user.updated'; data: ClerkWebhookUser }
  | { type: 'user.deleted'; data: z.infer<typeof clerkWebhookDeletedSchema> }
  | { type: 'ignored'; rawType: string; data: Record<string, unknown> };

export function extractClerkUserProfile(data: ClerkWebhookUser): ClerkUserProfile {
  const primaryEmailEntry =
    data.email_addresses.find(
      (entry) => entry.id === data.primary_email_address_id
    ) ?? data.email_addresses[0];

  const email = primaryEmailEntry?.email_address ?? `${data.id}@clerk.local`;
  const emailVerified = primaryEmailEntry?.verification?.status === 'verified';

  const fullName = [data.first_name, data.last_name]
    .map((part) => part?.trim() ?? '')
    .filter(Boolean)
    .join(' ');

  const emailLocalPart = email.split('@')[0]?.trim() ?? '';
  const name =
    fullName ||
    data.username?.trim() ||
    emailLocalPart ||
    'Candidato PMBA';

  return {
    clerkId: data.id,
    email,
    emailVerified,
    name,
    image: data.image_url?.trim() || null,
  };
}

export class ClerkWebhookVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ClerkWebhookVerificationError';
  }
}

export function verifyAndParseClerkWebhook(
  rawBody: string,
  headers: SvixHeaders,
  signingSecret: string
): ParsedClerkWebhookEvent {
  if (!headers.svixId || !headers.svixTimestamp || !headers.svixSignature) {
    throw new ClerkWebhookVerificationError(
      'Cabeçalhos Svix obrigatórios ausentes (svix-id, svix-timestamp, svix-signature).'
    );
  }

  let verified: unknown;
  try {
    const wh = new Webhook(signingSecret);
    wh.verify(rawBody, {
      'svix-id': headers.svixId,
      'svix-timestamp': headers.svixTimestamp,
      'svix-signature': headers.svixSignature,
    });
    verified = JSON.parse(rawBody);
  } catch {
    throw new ClerkWebhookVerificationError(
      'Assinatura ou JSON do webhook Clerk inválido.'
    );
  }

  const envelope = clerkWebhookEnvelopeSchema.safeParse(verified);
  if (!envelope.success) {
    throw new ClerkWebhookVerificationError(
      'Payload do webhook Clerk em formato inválido.'
    );
  }

  const { type, data } = envelope.data;
  if (type === 'user.created' || type === 'user.updated') {
    const parsedUser = clerkWebhookUserSchema.safeParse(data);
    if (!parsedUser.success) {
      throw new ClerkWebhookVerificationError(
        `Dados de usuário inválidos para evento ${type}.`
      );
    }
    return { type, data: parsedUser.data };
  }

  if (type === 'user.deleted') {
    const parsedDeleted = clerkWebhookDeletedSchema.safeParse(data);
    if (!parsedDeleted.success) {
      throw new ClerkWebhookVerificationError(
        'Dados inválidos para evento user.deleted.'
      );
    }
    return { type, data: parsedDeleted.data };
  }

  return { type: 'ignored', rawType: type, data };
}
