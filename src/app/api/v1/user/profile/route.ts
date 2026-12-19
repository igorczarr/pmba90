import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { updateUserAccountSchema } from '@/modules/user/profile-schema';

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireSession();
    const raw: unknown = await req.json();
    const parsed = updateUserAccountSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos ao atualizar perfil.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const [updated] = await db
      .update(users)
      .set({
        name: parsed.data.name,
        image: parsed.data.image,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        role: users.role,
      });

    if (!updated) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Usuário não encontrado.',
          },
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
