import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  deleteUserByClerkId,
  upsertUserFromClerkProfile,
} from '@/lib/clerk-user-sync';
import {
  ClerkWebhookVerificationError,
  extractClerkUserProfile,
  verifyAndParseClerkWebhook,
} from '@/lib/clerk-webhook';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const signingSecret =
    process.env.CLERK_WEBHOOK_SIGNING_SECRET ??
    process.env.CLERK_WEBHOOK_SECRET;

  if (!signingSecret) {
    return NextResponse.json(
      { error: 'Webhook signing secret not configured.' },
      { status: 500 }
    );
  }

  const rawBody = await request.text();

  let event;
  try {
    event = verifyAndParseClerkWebhook(
      rawBody,
      {
        svixId: request.headers.get('svix-id'),
        svixTimestamp: request.headers.get('svix-timestamp'),
        svixSignature: request.headers.get('svix-signature'),
      },
      signingSecret
    );
  } catch (err) {
    if (err instanceof ClerkWebhookVerificationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Falha ao validar webhook do Clerk.' },
      { status: 400 }
    );
  }

  try {
    const db = getDb();

    if (event.type === 'user.created' || event.type === 'user.updated') {
      const profile = extractClerkUserProfile(event.data);
      const user = await upsertUserFromClerkProfile(db, profile);
      return NextResponse.json({
        ok: true,
        action: 'upserted',
        userId: user.id,
      });
    }

    if (event.type === 'user.deleted') {
      const clerkId = event.data.id;
      if (!clerkId) {
        return NextResponse.json({ ok: true, ignored: true, reason: 'missing_id' });
      }
      const deleted = await deleteUserByClerkId(db, clerkId);
      return NextResponse.json({
        ok: true,
        action: deleted ? 'deleted' : 'not_found',
      });
    }

    return NextResponse.json({
      ok: true,
      ignored: true,
      type: event.type === 'ignored' ? event.rawType : event.type,
    });
  } catch (err) {
    console.error('[webhooks/clerk] sync error:', err);
    return NextResponse.json(
      { error: 'Erro interno ao sincronizar usuário.' },
      { status: 500 }
    );
  }
}
