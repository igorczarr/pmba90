import { Webhook } from 'svix';
import { describe, expect, it } from 'vitest';
import {
  ClerkWebhookVerificationError,
  extractClerkUserProfile,
  verifyAndParseClerkWebhook,
} from './clerk-webhook';

const TEST_SECRET = 'whsec_dGVzdF9zZWNyZXRfcG1iYTkwX2NsZXJrX3dlYmhvb2tfMTIzNDU=';

function signPayload(payload: object, secret = TEST_SECRET, msgId = 'msg_test_001') {
  const rawBody = JSON.stringify(payload);
  const timestamp = new Date();
  const wh = new Webhook(secret);
  const signature = wh.sign(msgId, timestamp, rawBody);
  return {
    rawBody,
    headers: {
      svixId: msgId,
      svixTimestamp: String(Math.floor(timestamp.getTime() / 1000)),
      svixSignature: signature,
    },
  };
}

describe('clerk-webhook', () => {
  it('verifies valid Svix signatures for user.created, user.updated, and user.deleted', () => {
    const created = signPayload({
      type: 'user.created',
      data: {
        id: 'user_abc123',
        first_name: 'Ana',
        last_name: 'Souza',
        image_url: 'https://img.clerk.com/avatar.png',
        primary_email_address_id: 'idn_1',
        email_addresses: [
          {
            id: 'idn_1',
            email_address: 'ana@pmba90.test',
            verification: { status: 'verified' },
          },
        ],
      },
    });

    const parsedCreated = verifyAndParseClerkWebhook(
      created.rawBody,
      created.headers,
      TEST_SECRET
    );
    expect(parsedCreated.type).toBe('user.created');
    if (parsedCreated.type === 'user.created') {
      expect(extractClerkUserProfile(parsedCreated.data)).toEqual({
        clerkId: 'user_abc123',
        email: 'ana@pmba90.test',
        emailVerified: true,
        name: 'Ana Souza',
        image: 'https://img.clerk.com/avatar.png',
      });
    }

    const updated = signPayload({
      type: 'user.updated',
      data: {
        id: 'user_abc123',
        email_addresses: [{ id: 'idn_1', email_address: 'ana2@pmba90.test' }],
        primary_email_address_id: 'idn_1',
      },
    });
    const parsedUpdated = verifyAndParseClerkWebhook(
      updated.rawBody,
      updated.headers,
      TEST_SECRET
    );
    expect(parsedUpdated.type).toBe('user.updated');
    if (parsedUpdated.type === 'user.updated') {
      expect(extractClerkUserProfile(parsedUpdated.data)).toEqual({
        clerkId: 'user_abc123',
        email: 'ana2@pmba90.test',
        emailVerified: false,
        name: 'ana2',
        image: null,
      });
    }

    const deleted = signPayload({
      type: 'user.deleted',
      data: { id: 'user_abc123', deleted: true },
    });
    const parsedDeleted = verifyAndParseClerkWebhook(
      deleted.rawBody,
      deleted.headers,
      TEST_SECRET
    );
    expect(parsedDeleted.type).toBe('user.deleted');
    if (parsedDeleted.type === 'user.deleted') {
      expect(parsedDeleted.data.id).toBe('user_abc123');
    }
  });

  it('rejects missing Svix headers, invalid signature, and tampered body', () => {
    const valid = signPayload({
      type: 'user.deleted',
      data: { id: 'user_xyz', deleted: true },
    });

    expect(() =>
      verifyAndParseClerkWebhook(
        valid.rawBody,
        { svixId: null, svixTimestamp: valid.headers.svixTimestamp, svixSignature: valid.headers.svixSignature },
        TEST_SECRET
      )
    ).toThrow(ClerkWebhookVerificationError);

    expect(() =>
      verifyAndParseClerkWebhook(
        valid.rawBody,
        { ...valid.headers, svixSignature: 'v1,invalidSignature==' },
        TEST_SECRET
      )
    ).toThrow(ClerkWebhookVerificationError);

    expect(() =>
      verifyAndParseClerkWebhook(
        valid.rawBody.replace('user_xyz', 'user_evil'),
        valid.headers,
        TEST_SECRET
      )
    ).toThrow(ClerkWebhookVerificationError);
  });
});
