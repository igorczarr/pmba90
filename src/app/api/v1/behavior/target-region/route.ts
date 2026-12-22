import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { competitionRegions, userStudyProfiles } from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getOrCreateStudyProfile } from '@/modules/behavior/behavior-service';
import { updateTargetRegionSchema } from '@/modules/behavior/profile-schema';
import { resolveRegionalCutoffContext } from '@/modules/behavior/regional-queries';

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireSession();
    const raw: unknown = await req.json();
    const parsed = updateTargetRegionSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message:
              parsed.error.issues[0]?.message ??
              'Dados inválidos para atualizar região alvo.',
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const { targetRegionCode, targetGender, targetModality } = parsed.data;

    const [region] = await db
      .select({ code: competitionRegions.code })
      .from(competitionRegions)
      .where(eq(competitionRegions.code, targetRegionCode))
      .limit(1);

    if (!region) {
      return NextResponse.json(
        {
          error: {
            code: 'REGION_NOT_FOUND',
            message: 'Região PMBA selecionada não foi encontrada no edital ativo.',
          },
        },
        { status: 404 }
      );
    }

    // Guarantee profile row exists before updating regional bracket
    await getOrCreateStudyProfile(db, user.id);

    await db
      .update(userStudyProfiles)
      .set({
        targetRegionCode,
        targetGender,
        targetModality,
        updatedAt: new Date(),
      })
      .where(eq(userStudyProfiles.userId, user.id));

    const regionalContext = await resolveRegionalCutoffContext(db, {
      targetRegionCode,
      targetGender,
      targetModality,
    });

    return NextResponse.json({
      targetRegionCode,
      targetGender,
      targetModality,
      regionalContext,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
