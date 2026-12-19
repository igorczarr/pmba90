import { eq, or } from 'drizzle-orm';
import type { Database } from '@/db';
import { users } from '@/db/schema';
import type { ClerkUserProfile } from './clerk-webhook';

export interface SyncedUserRecord {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: 'candidate' | 'admin' | 'reviewer';
}

export async function upsertUserFromClerkProfile(
  db: Database,
  profile: ClerkUserProfile
): Promise<SyncedUserRecord> {
  const now = new Date();

  let [existing] = await db
    .select({
      id: users.id,
      clerkId: users.clerkId,
      name: users.name,
      email: users.email,
      image: users.image,
      role: users.role,
    })
    .from(users)
    .where(or(eq(users.clerkId, profile.clerkId), eq(users.id, profile.clerkId)))
    .limit(1);

  if (!existing) {
    [existing] = await db
      .select({
        id: users.id,
        clerkId: users.clerkId,
        name: users.name,
        email: users.email,
        image: users.image,
        role: users.role,
      })
      .from(users)
      .where(eq(users.email, profile.email))
      .limit(1);
  }

  if (existing) {
    const preserveLocalAvatar = Boolean(existing.image?.startsWith('data:image/'));
    const nextImage = preserveLocalAvatar
      ? existing.image
      : (profile.image ?? existing.image ?? null);

    const [updated] = await db
      .update(users)
      .set({
        clerkId: profile.clerkId,
        name: profile.name,
        email: profile.email,
        emailVerified: profile.emailVerified,
        image: nextImage,
        updatedAt: now,
      })
      .where(eq(users.id, existing.id))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        role: users.role,
      });

    if (!updated) {
      throw new Error('Falha ao atualizar usuário sincronizado do Clerk.');
    }

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      image: updated.image ?? null,
      role: updated.role,
    };
  }

  const existingAdmin = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, 'admin'))
    .limit(1);

  const assignedRole: 'admin' | 'candidate' =
    existingAdmin.length === 0 ? 'admin' : 'candidate';

  const [created] = await db
    .insert(users)
    .values({
      id: profile.clerkId,
      clerkId: profile.clerkId,
      name: profile.name,
      email: profile.email,
      emailVerified: profile.emailVerified,
      image: profile.image,
      role: assignedRole,
      createdAt: now,
      updatedAt: now,
    })
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      role: users.role,
    });

  if (!created) {
    throw new Error('Falha ao inserir usuário sincronizado do Clerk.');
  }

  return {
    id: created.id,
    name: created.name,
    email: created.email,
    image: created.image ?? null,
    role: created.role,
  };
}

export async function deleteUserByClerkId(
  db: Database,
  clerkId: string
): Promise<boolean> {
  const deleted = await db
    .delete(users)
    .where(or(eq(users.clerkId, clerkId), eq(users.id, clerkId)))
    .returning({ id: users.id });
  return deleted.length > 0;
}
