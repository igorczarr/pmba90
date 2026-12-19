import { config } from 'dotenv';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { users } from '@/db/schema';

config({ path: '.env.local' });

const BASE_URL = (process.env.SMOKE_BASE_URL ?? 'http://127.0.0.1:3000').replace(
  /\/+$/,
  ''
);
const WITH_REPORTS = process.argv.includes('--with-reports');
const WITH_BEHAVIOR = process.argv.includes('--with-behavior');
const WITH_LIBRARY = process.argv.includes('--with-library');

class CookieJar {
  private readonly cookies = new Map<string, string>();

  update(res: Response): void {
    const setCookies =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : [];
    for (const raw of setCookies) {
      const firstPart = raw.split(';', 1)[0];
      if (!firstPart) continue;
      const eqIdx = firstPart.indexOf('=');
      if (eqIdx <= 0) continue;
      const name = firstPart.slice(0, eqIdx).trim();
      const val = firstPart.slice(eqIdx + 1).trim();
      if (val) {
        this.cookies.set(name, val);
      } else {
        this.cookies.delete(name);
      }
    }
  }

  header(): string {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  get size(): number {
    return this.cookies.size;
  }
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function main() {
  const jar = new CookieJar();
  const testEmail = `smoke-pmba90-${Date.now()}@local.test`;
  const testPassword = `SmokeTest#${Date.now()}!`;
  const db = getDb();

  async function req(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const cookieHeader = jar.header();
    if (cookieHeader) {
      headers.set('Cookie', cookieHeader);
    }
    if (!headers.has('Origin')) {
      headers.set('Origin', BASE_URL);
    }
    const res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers,
      redirect: 'manual',
    });
    jar.update(res);
    return res;
  }

  console.log(`[smoke] BASE_URL=${BASE_URL} withReports=${WITH_REPORTS} withBehavior=${WITH_BEHAVIOR}`);

  try {
    // 1. Better Auth sign-up
    const signUpRes = await req('/api/auth/sign-up/email', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Smoke Test PMBA',
        email: testEmail,
        password: testPassword,
      }),
    });
    const signUpBody = (await signUpRes.json().catch(() => ({}))) as {
      user?: { id?: string; email?: string };
      message?: string;
      error?: unknown;
    };
    assert(
      signUpRes.status === 200 || signUpRes.status === 201,
      `sign-up status=${signUpRes.status} body=${JSON.stringify(signUpBody)}`
    );
    assert(jar.size > 0, 'sign-up não retornou cookie de sessão.');
    console.log(`[smoke] 1/7 sign-up OK (cookies=${jar.size})`);

    // 2. Catalog
    const catRes = await req('/api/v1/exams/catalog');
    const catBody = (await catRes.json()) as {
      officialExams?: unknown[];
      simulados?: unknown[];
    };
    assert(catRes.status === 200, `catalog status=${catRes.status}`);
    assert(
      Array.isArray(catBody.officialExams) && catBody.officialExams.length >= 4,
      `officialExams inesperado: ${catBody.officialExams?.length}`
    );
    assert(
      Array.isArray(catBody.simulados) && catBody.simulados.length === 30,
      `simulados inesperado: ${catBody.simulados?.length}`
    );
    console.log(
      `[smoke] 2/7 catalog OK (official=${catBody.officialExams.length}, simulados=${catBody.simulados.length})`
    );

    // 3. Create practice session
    const sessRes = await req('/api/v1/practice/sessions', {
      method: 'POST',
      body: JSON.stringify({
        mode: 'practice',
        filters: {
          bankMode: 'commented_daily',
          onlyUnseen: true,
          limit: 2,
        },
      }),
    });
    const sessBody = (await sessRes.json()) as {
      attemptId?: string;
      items?: Array<{ questionId: string; questionVersionId: string }>;
      error?: unknown;
    };
    assert(
      sessRes.status === 200 || sessRes.status === 201,
      `sessions status=${sessRes.status} body=${JSON.stringify(sessBody)}`
    );
    assert(sessBody.attemptId, 'attemptId ausente na sessão.');
    assert(
      Array.isArray(sessBody.items) && sessBody.items.length >= 1,
      'nenhuma questão retornada na sessão.'
    );
    const firstItem = sessBody.items[0]!;
    console.log(
      `[smoke] 3/7 practice/sessions OK (items=${sessBody.items.length})`
    );

    // 4. Submit response (exercises getTransactionalDb() via Neon Pool + FSRS-6)
    const respRes = await req('/api/v1/practice/responses', {
      method: 'POST',
      body: JSON.stringify({
        attemptId: sessBody.attemptId,
        questionVersionId: firstItem.questionVersionId,
        selectedLetter: 'A',
        confidenceLevel: 3,
        durationSeconds: 45,
      }),
    });
    const respBody = (await respRes.json()) as {
      responseId?: string;
      isFirstSeen?: boolean;
      explanation?: { objectiveExplanation?: string };
      fsrs?: { skillCode?: string; scheduledDays?: number } | null;
      error?: unknown;
    };
    assert(
      respRes.status === 201,
      `responses status=${respRes.status} body=${JSON.stringify(respBody)}`
    );
    assert(respBody.responseId, 'responseId ausente.');
    assert(respBody.isFirstSeen === true, 'isFirstSeen deveria ser true.');
    assert(
      typeof respBody.explanation?.objectiveExplanation === 'string' &&
        respBody.explanation.objectiveExplanation.length > 0,
      'objectiveExplanation ausente.'
    );
    assert(respBody.fsrs?.skillCode, 'fsrs summary ausente.');
    console.log(
      `[smoke] 4/7 practice/responses Pool+FSRS OK (skill=${respBody.fsrs.skillCode}, days=${respBody.fsrs.scheduledDays})`
    );

    // 5. Save diagnosis E1-E9
    const diagRes = await req(
      `/api/v1/practice/responses/${respBody.responseId}/diagnosis`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          diagnoses: [
            { errorCode: 'E2', isPrimary: true, notes: 'Smoke test diagnosis' },
          ],
        }),
      }
    );
    const diagBody = await diagRes.json().catch(() => ({}));
    assert(
      diagRes.status === 200,
      `diagnosis status=${diagRes.status} body=${JSON.stringify(diagBody)}`
    );
    console.log('[smoke] 5/7 diagnosis PATCH OK');

    // 6. Reviews today
    const revRes = await req('/api/v1/reviews/today');
    assert(revRes.status === 200, `reviews/today status=${revRes.status}`);
    console.log('[smoke] 6/7 reviews/today OK');

    // 7. Analytics overview
    const anaRes = await req('/api/v1/analytics/overview');
    const anaBody = (await anaRes.json()) as { totalResponses?: number };
    assert(anaRes.status === 200, `analytics/overview status=${anaRes.status}`);
    assert(
      typeof anaBody.totalResponses === 'number' && anaBody.totalResponses >= 1,
      `totalResponses esperado >= 1, recebido ${anaBody.totalResponses}`
    );
    console.log(
      `[smoke] 7/7 analytics/overview OK (totalResponses=${anaBody.totalResponses})`
    );

    // 8. Optional question reports flow
    if (WITH_REPORTS) {
      const createRepRes = await req(
        `/api/v1/questions/${firstItem.questionId}/reports`,
        {
          method: 'POST',
          body: JSON.stringify({
            questionVersionId: firstItem.questionVersionId,
            category: 'enunciado',
            description: 'Smoke test report creation.',
          }),
        }
      );
      const createRepBody = (await createRepRes.json()) as {
        reportId?: string;
        status?: string;
      };
      assert(
        createRepRes.status === 201,
        `create report status=${createRepRes.status} body=${JSON.stringify(createRepBody)}`
      );
      assert(createRepBody.reportId, 'reportId ausente.');
      assert(createRepBody.status === 'open', 'status inicial deveria ser open.');

      // Promote ONLY the synthetic smoke test user to admin for triage test
      await db
        .update(users)
        .set({ role: 'admin' })
        .where(eq(users.email, testEmail));

      const listRepRes = await req('/api/v1/reports?status=open');
      const listRepBody = (await listRepRes.json()) as {
        reports?: Array<{ id: string }>;
        openCount?: number;
      };
      assert(
        listRepRes.status === 200,
        `list reports status=${listRepRes.status}`
      );
      assert(
        Array.isArray(listRepBody.reports) &&
          listRepBody.reports.some((r) => r.id === createRepBody.reportId),
        'report criado não apareceu na fila open.'
      );

      const patchRepRes = await req(`/api/v1/reports/${createRepBody.reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'resolved',
          resolutionNotes: 'Verificado no smoke test.',
        }),
      });
      const patchRepBody = (await patchRepRes.json()) as { status?: string };
      assert(
        patchRepRes.status === 200,
        `patch report status=${patchRepRes.status}`
      );
      assert(
        patchRepBody.status === 'resolved',
        `status esperado resolved, recebido ${patchRepBody.status}`
      );
      console.log('[smoke] 8/8 question_reports POST+GET+PATCH OK');
    }

    // 9. Optional BIPL behavior flow
    if (WITH_BEHAVIOR) {
      const profRes = await req('/api/v1/behavior/profile', {
        method: 'PUT',
        body: JSON.stringify({
          profileTier: 'intensivo',
          dailyMinutesTarget: 60,
          dailyQuestionsTarget: 30,
          weeklyDaysTarget: 6,
          scheduledRestWeekday: 0,
          implementationIntentions: [
            {
              id: 'smoke-int-1',
              trigger: 'chegar do trabalho',
              action: 'iniciar missão de 20 min',
              durationMinutes: 20,
            },
          ],
        }),
      });
      assert(profRes.status === 200, `profile PUT status=${profRes.status}`);

      const ccRes = await req('/api/v1/behavior/command-center?minutes=10');
      const ccBody = (await ccRes.json()) as {
        recommendation?: { id?: string; blocks?: unknown[]; rationale?: string };
        readiness?: { score?: number };
        streak?: { currentStreak?: number };
        dailyIndicators?: { study?: unknown };
      };
      assert(ccRes.status === 200, `command-center status=${ccRes.status}`);
      assert(
        typeof ccBody.recommendation?.id === 'string' &&
          ccBody.recommendation.id.length > 0,
        'recommendation.id ausente em command-center.'
      );
      assert(
        Array.isArray(ccBody.recommendation.blocks) &&
          ccBody.recommendation.blocks.length >= 1,
        'blocks ausentes na recomendação.'
      );
      assert(
        typeof ccBody.readiness?.score === 'number',
        'readiness.score ausente.'
      );

      const missSessRes = await req('/api/v1/practice/sessions', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'mission',
          recommendationId: ccBody.recommendation.id,
        }),
      });
      const missSessBody = (await missSessRes.json()) as {
        attemptId?: string;
        items?: Array<{ questionVersionId: string }>;
        missionContext?: { recommendationId?: string };
      };
      assert(
        missSessRes.status === 201,
        `mission session status=${missSessRes.status}`
      );
      assert(
        Boolean(missSessBody.attemptId) &&
          (missSessBody.items?.length ?? 0) >= 1 &&
          missSessBody.missionContext?.recommendationId ===
            ccBody.recommendation.id,
        'sessão mission não retornou items/missionContext esperados.'
      );

      const missHubRes = await req('/api/v1/behavior/missions');
      const missHubBody = (await missHubRes.json()) as {
        totalXp?: number;
        missions?: unknown[];
        achievements?: unknown[];
      };
      assert(missHubRes.status === 200, `missions hub status=${missHubRes.status}`);
      assert(
        typeof missHubBody.totalXp === 'number' &&
          Array.isArray(missHubBody.missions) &&
          missHubBody.missions.length >= 1 &&
          Array.isArray(missHubBody.achievements) &&
          missHubBody.achievements.length === 10,
        'dados incompletos em /api/v1/behavior/missions.'
      );
      console.log(
        `[smoke] 9/9 BIPL behavior flow OK (xp=${missHubBody.totalXp}, missions=${missHubBody.missions.length}, readiness=${ccBody.readiness.score})`
      );
    }

    if (WITH_LIBRARY) {
      const hojeRes = await req('/hoje');
      assert(hojeRes.status === 200, `/hoje status=${hojeRes.status}`);

      const todayRes = await req('/api/v1/library/today');
      const todayBody = (await todayRes.json()) as {
        primaryUnit?: {
          id: string;
          slug: string;
          skillId?: string | null;
          videos?: Array<{ id: string }>;
          progress?: { status: string };
        } | null;
      };
      assert(todayRes.status === 200, `library/today status=${todayRes.status}`);
      assert(
        Boolean(todayBody.primaryUnit?.id),
        'primaryUnit ausente em /api/v1/library/today.'
      );
      const unitId = todayBody.primaryUnit!.id;
      const firstVideoId = todayBody.primaryUnit!.videos?.[0]?.id;

      // Video progress MUST NOT award XP or validate unit mastery
      if (firstVideoId) {
        const vidRes = await req(`/api/v1/library/videos/${firstVideoId}/progress`, {
          method: 'POST',
          body: JSON.stringify({ watchedSecondsDelta: 120, completed: true }),
        });
        const vidBody = (await vidRes.json()) as {
          xpAwarded?: number;
          unitStatus?: string;
        };
        assert(vidRes.status === 200, `video progress status=${vidRes.status}`);
        assert(vidBody.xpAwarded === 0, `video awarded XP=${vidBody.xpAwarded}`);
        assert(
          vidBody.unitStatus !== 'validated',
          'video watching alone must NEVER validate a unit'
        );
      }

      // Save study note and confirm validation threshold works
      const noteRes = await req(`/api/v1/library/notes/${unitId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: 'Resumo E2E',
          summaryMarkdown:
            'Este é um resumo sintético de validação do fluxo diário com mais de trinta palavras para assegurar que a persistência no banco Neon funcione corretamente sem perder dados nem alterar métricas de domínio sem questões inéditas confiáveis.',
          activeRecallAnswers: {
            r1: 'Explicação salva durante o smoke test automatizado.',
          },
        }),
      });
      const noteBody = (await noteRes.json()) as {
        noteValid?: boolean;
        wordCount?: number;
      };
      assert(noteRes.status === 200, `note PUT status=${noteRes.status}`);
      assert(
        noteBody.noteValid === true && (noteBody.wordCount ?? 0) >= 30,
        'resumo salvo não atingiu noteValid=true.'
      );

      // Practice session filtered by skillId
      if (todayBody.primaryUnit!.skillId) {
        const skSessRes = await req('/api/v1/practice/sessions', {
          method: 'POST',
          body: JSON.stringify({
            mode: 'practice',
            filters: {
              skillId: todayBody.primaryUnit!.skillId,
              onlyUnseen: true,
              limit: 5,
            },
          }),
        });
        assert(
          skSessRes.status === 201,
          `skill practice session status=${skSessRes.status}`
        );
      }

      // Annotations CRUD (highlight/underline/pin/comment)
      const annCreateRes = await req('/api/v1/library/annotations', {
        method: 'POST',
        body: JSON.stringify({
          studyUnitId: unitId,
          blockId: 'lesson-0',
          kind: 'highlight',
          color: 'amber',
          startOffset: 0,
          endOffset: 10,
          selectedText: 'Por que es',
          commentText: 'Ponto chave E2E',
        }),
      });
      const annCreateBody = (await annCreateRes.json()) as {
        annotation?: { id: string; commentText: string | null };
      };
      assert(
        annCreateRes.status === 201 && Boolean(annCreateBody.annotation?.id),
        `annotation POST status=${annCreateRes.status}`
      );
      const annId = annCreateBody.annotation!.id;

      const annListRes = await req(
        `/api/v1/library/annotations?studyUnitId=${encodeURIComponent(unitId)}`
      );
      const annListBody = (await annListRes.json()) as {
        annotations?: Array<{ id: string }>;
      };
      assert(
        annListRes.status === 200 &&
          (annListBody.annotations?.some((a) => a.id === annId) ?? false),
        'annotation GET não retornou marcação criada.'
      );

      const annPatchRes = await req(`/api/v1/library/annotations/${annId}`, {
        method: 'PATCH',
        body: JSON.stringify({ commentText: 'Comentário atualizado E2E', color: 'olive' }),
      });
      assert(
        annPatchRes.status === 200,
        `annotation PATCH status=${annPatchRes.status}`
      );

      const annDelRes = await req(`/api/v1/library/annotations/${annId}`, {
        method: 'DELETE',
      });
      assert(
        annDelRes.status === 200,
        `annotation DELETE status=${annDelRes.status}`
      );

      console.log('[smoke] 10/10 Library + Adaptive Study + Annotations flow OK');
    }

    console.log('[smoke] SUCESSO TOTAL');
  } finally {
    const deleted = await db
      .delete(users)
      .where(eq(users.email, testEmail))
      .returning({ id: users.id });
    console.log(
      `[smoke] cleanup: removido(s) ${deleted.length} usuário(s) sintético(s) (${testEmail})`
    );
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[smoke] FALHOU:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
