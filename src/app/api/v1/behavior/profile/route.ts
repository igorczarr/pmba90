import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { userStudyProfiles } from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getOrCreateStudyProfile } from '@/modules/behavior/behavior-service';
import { updateStudyProfileSchema } from '@/modules/behavior/profile-schema';
import { getTodayStudyPlan } from '@/modules/library/library-queries';

export async function GET() {
  try {
    const user = await requireSession();
    const db = getDb();
    const profile = await getOrCreateStudyProfile(db, user.id);
    return NextResponse.json({ profile });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireSession();
    const raw: unknown = await req.json();
    const parsed = updateStudyProfileSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos ao atualizar perfil de estudo.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = new Date();
    const d = parsed.data;

    await db
      .insert(userStudyProfiles)
      .values({
        userId: user.id,
        profileTier: d.profileTier,
        dailyMinutesTarget: d.dailyMinutesTarget,
        dailyQuestionsTarget: d.dailyQuestionsTarget,
        weeklyDaysTarget: d.weeklyDaysTarget,
        scheduledRestWeekday: d.scheduledRestWeekday,
        implementationIntentions: d.implementationIntentions,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userStudyProfiles.userId,
        set: {
          profileTier: d.profileTier,
          dailyMinutesTarget: d.dailyMinutesTarget,
          dailyQuestionsTarget: d.dailyQuestionsTarget,
          weeklyDaysTarget: d.weeklyDaysTarget,
          scheduledRestWeekday: d.scheduledRestWeekday,
          implementationIntentions: d.implementationIntentions,
          updatedAt: now,
        },
      });

    try {
      await getTodayStudyPlan(db, user.id, { forceRecalculate: true });
    } catch {
      // Non-blocking: study profile already updated
    }

    return NextResponse.json({
      profile: {
        userId: user.id,
        ...d,
      },
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
