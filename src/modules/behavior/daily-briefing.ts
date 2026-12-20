import type { OverviewWithReviews } from '@/modules/analytics/analytics-service';
import type {
  CompetencyHeatmapItem,
  ErrorIntelligenceSummary,
} from './performance-intelligence';

export interface DailyQuote {
  text: string;
  reference: string;
  dateKey: string;
}

export interface AccuracyAnalysis {
  hasData: boolean;
  unseenReliableTotal: number;
  unseenReliableCorrect: number;
  reliableAccuracyPct: number | null;
  todayReliableTotal: number;
  todayReliableCorrect: number;
  todayAccuracyPct: number | null;
  chutesCount: number;
  repeatedAccuracyPct: number | null;
  strongestSubject: {
    subjectName: string;
    accuracyPct: number;
    sample: number;
  } | null;
  weakestSubject: {
    subjectId: string;
    subjectName: string;
    accuracyPct: number;
    sample: number;
  } | null;
  topErrorCode: {
    code: string;
    label: string;
    pct: number;
    intervention: string;
  } | null;
  summaryLine: string;
}

export interface AssertivenessSuggestion {
  id: string;
  priority: 'alta' | 'media' | 'manutencao';
  title: string;
  rationale: string;
  actionLabel: string;
  href: string;
}

export interface DailyBriefingDTO {
  quote: DailyQuote;
  accuracyAnalysis: AccuracyAnalysis;
  studySuggestions: AssertivenessSuggestion[];
}

export const DAILY_QUOTES: ReadonlyArray<{ text: string; reference: string }> = [
  { text: 'Treinamento duro, combate fácil. Cada hora de estudo hoje forja a firmeza no dia da prova.', reference: 'Doutrina de Prontidão' },
  { text: 'A farda não é um privilégio dado ao acaso; é a recompensa de quem sustenta a disciplina em silêncio.', reference: 'Formação de Soldado' },
  { text: 'Missão dada é missão cumprida. Feche o plano de hoje antes de encerrar o turno.', reference: 'Ordem do Dia' },
  { text: 'Não espere vontade para avançar. O soldado cumpre a escala faça chuva, faça sol.', reference: 'Disciplina Operacional' },
  { text: 'Onde muitos recuam diante do cansaço, quem honra o objetivo mantém a posição e segue.', reference: 'Firmeza de Propósito' },
  { text: 'A preparação silenciosa de cada madrugada define quem veste a farda na solenidade.', reference: 'Vocação PMBA' },
  { text: 'Errou na instrução? Corrija a postura, ajuste a mira e avance mais forte na próxima rodada.', reference: 'Treinamento Duro' },
  { text: 'Prontidão se constrói no tempo de paz. Estude hoje como quem já responde pela própria missão.', reference: 'Doutrina de Prontidão' },
  { text: 'Nenhuma conquista honrada nasce da pressa. Constância e rigor vencem qualquer obstáculo.', reference: 'Código de Honra' },
  { text: 'Mantenha a cabeça fria sob pressão. Na prova, como no serviço, vence quem controla o próprio ritmo.', reference: 'Controle Operacional' },
  { text: 'Um dia sem desistir vale mais que mil planos perfeitos deixados no papel.', reference: 'Ordem do Dia' },
  { text: 'Coragem não é ausência de dúvida; é entrar em forma mesmo cansado e cumprir a missão.', reference: 'Espírito de Corpo' },
  { text: 'Quem respeita o próprio preparo não negocia com o atalho nem com a desculpa.', reference: 'Código de Honra' },
  { text: 'A Bahia exige preparo, equilíbrio e honra. Comece provando esses valores na sua mesa de estudo.', reference: 'Guarda da Bahia' },
  { text: 'Cada revisão concluída é uma trincheira reforçada contra o esquecimento.', reference: 'Doutrina de Prontidão' },
  { text: 'Resiliência é cair de uma questão difícil, analisar a causa e voltar ainda mais afiado.', reference: 'Formação de Soldado' },
  { text: 'Grandes campanhas são vencidas passo a passo, dia após dia, sem abandonar a fileira.', reference: 'Firmeza de Propósito' },
  { text: 'A disciplina é o elo entre o sonho de servir e a aprovação no Diário Oficial.', reference: 'Vocação PMBA' },
  { text: 'Não meça seu esforço pela facilidade da tarefa, mas pela firmeza de quem não abandona o posto.', reference: 'Disciplina Operacional' },
  { text: 'Quem sua na instrução economiza hesitação no campo de prova.', reference: 'Treinamento Duro' },
  { text: 'Foco absoluto no objetivo: proteja sua rotina de estudo como se protege uma missão prioritária.', reference: 'Ordem do Dia' },
  { text: 'O cansaço passa depois da linha de chegada; a honra da conquista permanece para sempre.', reference: 'Código de Honra' },
  { text: 'Honre o compromisso que você assumiu consigo mesmo. Um passo firme hoje aproxima a nomeação.', reference: 'Firmeza de Propósito' },
  { text: 'Soldado preparado não improvisa no momento decisivo; executa o que repetiu com excelência.', reference: 'Disciplina Operacional' },
  { text: 'Mantenha o moral elevado e os pés no chão. A evolução real nasce do trabalho constante.', reference: 'Espírito de Corpo' },
  { text: 'Toda matéria dominada é um terreno conquistado que ninguém pode tirar de você.', reference: 'Doutrina de Prontidão' },
  { text: 'Descanse com honra no dia previsto e retorne à forma pronto para mais uma jornada.', reference: 'Gestão da Tropa' },
  { text: 'Não recue diante do volume do edital. Quebre o terreno em metas diárias e avance com ordem.', reference: 'Ordem do Dia' },
  { text: 'A vitória não sorri para quem promete mais, mas para quem permanece em combate até o fim.', reference: 'Espírito de Corpo' },
  { text: 'Servir e proteger começa no compromisso de se tornar, a cada dia, mais capaz do que ontem.', reference: 'Guarda da Bahia' },
];

export function selectDailyQuote(dateKey: string): DailyQuote {
  const parts = dateKey.split('-').map(Number);
  const y = parts[0] ?? 2026;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  const dayNumber = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  const idx = ((dayNumber % DAILY_QUOTES.length) + DAILY_QUOTES.length) % DAILY_QUOTES.length;
  const chosen = DAILY_QUOTES[idx] ?? DAILY_QUOTES[0]!;
  return {
    text: chosen.text,
    reference: chosen.reference,
    dateKey,
  };
}

export interface DailyBriefingInput {
  dateKey: string;
  overview: OverviewWithReviews;
  todayStats: {
    novelReliableCount: number;
    novelCorrectCount: number;
  };
  heatmapSkills: CompetencyHeatmapItem[];
  errorIntelligence: ErrorIntelligenceSummary;
  expectedBySubjectMap: Map<string, number>;
}

export function buildDailyBriefing(input: DailyBriefingInput): DailyBriefingDTO {
  const { dateKey, overview, todayStats, heatmapSkills, errorIntelligence, expectedBySubjectMap } =
    input;

  const quote = selectDailyQuote(dateKey);

  const reliableAccuracyPct =
    overview.reliableUnseenAccuracy !== null
      ? Math.round(overview.reliableUnseenAccuracy * 100)
      : null;

  const todayAccuracyPct =
    todayStats.novelReliableCount > 0
      ? Math.round((todayStats.novelCorrectCount / todayStats.novelReliableCount) * 100)
      : null;

  const repeatedAccuracyPct =
    overview.repeatedAccuracy !== null
      ? Math.round(overview.repeatedAccuracy * 100)
      : null;

  const eligibleStrong = overview.bySubject
    .filter((s) => s.unseenReliableTotal >= 3 && s.reliableAccuracy !== null)
    .sort((a, b) => {
      const diff = (b.reliableAccuracy ?? 0) - (a.reliableAccuracy ?? 0);
      return diff !== 0 ? diff : b.unseenReliableTotal - a.unseenReliableTotal;
    });

  const strongest = eligibleStrong[0];
  const strongestSubject = strongest
    ? {
        subjectName: strongest.subjectName,
        accuracyPct: Math.round((strongest.reliableAccuracy ?? 0) * 100),
        sample: strongest.unseenReliableTotal,
      }
    : null;

  const eligibleWeak = overview.bySubject
    .filter((s) => s.unseenReliableTotal >= 2 && s.reliableAccuracy !== null)
    .sort((a, b) => {
      const diff = (a.reliableAccuracy ?? 1) - (b.reliableAccuracy ?? 1);
      if (diff !== 0) return diff;
      const weightDiff =
        (expectedBySubjectMap.get(b.subjectId) ?? 5) -
        (expectedBySubjectMap.get(a.subjectId) ?? 5);
      return weightDiff;
    });

  const weakest = eligibleWeak[0];
  const weakestSubject = weakest
    ? {
        subjectId: weakest.subjectId,
        subjectName: weakest.subjectName,
        accuracyPct: Math.round((weakest.reliableAccuracy ?? 0) * 100),
        sample: weakest.unseenReliableTotal,
      }
    : null;

  const topErr = errorIntelligence.breakdown[0] ?? null;
  const topErrorCode = topErr
    ? {
        code: topErr.code,
        label: topErr.label,
        pct: topErr.pct,
        intervention: topErr.intervention,
      }
    : null;

  const hasData = overview.unseenReliableTotal > 0;
  let summaryLine: string;

  if (!hasData) {
    summaryLine =
      'Ainda sem histórico de questões. Resolva seu primeiro bloco de inéditas para mapear seus pontos fortes e fracos.';
  } else {
    const parts: string[] = [
      `Você acertou ${overview.unseenReliableCorrect} de ${overview.unseenReliableTotal} questões inéditas com segurança — ${reliableAccuracyPct ?? 0}%.`,
    ];
    if (overview.unseenChutesCount > 0) {
      const chuteLabel =
        overview.unseenChutesCount === 1
          ? '1 acerto no chute ficou fora da taxa real.'
          : `${overview.unseenChutesCount} acertos no chute ficaram fora da taxa real.`;
      parts.push(chuteLabel);
    }
    if (weakestSubject) {
      parts.push(
        `Maior espaço de ganho em ${weakestSubject.subjectName}, com ${weakestSubject.accuracyPct}%.`
      );
    }
    summaryLine = parts.join(' ');
  }

  const studySuggestions: AssertivenessSuggestion[] = [];

  if (weakestSubject && weakestSubject.accuracyPct < 80) {
    const criticalSkill = heatmapSkills.find(
      (sk) =>
        sk.subjectId === weakestSubject.subjectId &&
        (sk.state === 'critica' || sk.state === 'em_desenvolvimento')
    );
    const weight = expectedBySubjectMap.get(weakestSubject.subjectId) ?? 5;
    studySuggestions.push({
      id: 'weak-subject',
      priority: 'alta',
      title: `Reforçar ${weakestSubject.subjectName}`,
      rationale: criticalSkill
        ? `Taxa atual de ${weakestSubject.accuracyPct}% em ${weakestSubject.sample} questões · peso estimado de ${weight} questões na prova. Comece por ${criticalSkill.skillName}.`
        : `Taxa atual de ${weakestSubject.accuracyPct}% em ${weakestSubject.sample} questões · peso estimado de ${weight} questões na prova.`,
      actionLabel: 'Praticar matéria',
      href: `/resolver?subjectId=${weakestSubject.subjectId}&autostart=1`,
    });
  }

  if (topErrorCode) {
    studySuggestions.push({
      id: `error-${topErrorCode.code}`,
      priority: topErrorCode.pct >= 30 ? 'alta' : 'media',
      title: `Corrigir erro de ${topErrorCode.label.toLowerCase()}`,
      rationale: `Responde por ${topErrorCode.pct}% dos seus erros. ${topErrorCode.intervention}`,
      actionLabel: weakestSubject ? 'Aplicar no treino' : 'Ver diagnóstico',
      href: weakestSubject
        ? `/resolver?subjectId=${weakestSubject.subjectId}&autostart=1`
        : '/desempenho',
    });
  }

  if (overview.pendingReviewsToday > 0) {
    const revTitle =
      overview.pendingReviewsToday === 1
        ? 'Fazer 1 revisão agendada'
        : `Fazer ${overview.pendingReviewsToday} revisões agendadas`;
    studySuggestions.push({
      id: 'fsrs-reviews',
      priority: 'alta',
      title: revTitle,
      rationale:
        'Recuperar habilidades no ponto certo protege os pontos que você já conquistou.',
      actionLabel: 'Abrir revisões',
      href: '/revisoes',
    });
  } else {
    const untestedSubject = overview.bySubject
      .filter((s) => s.unseenReliableTotal === 0)
      .sort(
        (a, b) =>
          (expectedBySubjectMap.get(b.subjectId) ?? 5) -
          (expectedBySubjectMap.get(a.subjectId) ?? 5)
      )[0];

    const fallbackUntestedSkill = !untestedSubject
      ? heatmapSkills
          .filter((sk) => sk.state === 'nao_diagnosticada')
          .sort(
            (a, b) =>
              (expectedBySubjectMap.get(b.subjectId) ?? 5) -
              (expectedBySubjectMap.get(a.subjectId) ?? 5)
          )[0]
      : undefined;

    if (untestedSubject) {
      studySuggestions.push({
        id: 'diagnose-subject',
        priority: 'media',
        title: `Diagnosticar ${untestedSubject.subjectName}`,
        rationale:
          'Sem amostra confiável ainda nesta disciplina. Faça um bloco de 10 inéditas para calibrar seu mapa.',
        actionLabel: 'Iniciar bloco',
        href: `/resolver?subjectId=${untestedSubject.subjectId}&autostart=1`,
      });
    } else if (fallbackUntestedSkill) {
      studySuggestions.push({
        id: 'diagnose-skill',
        priority: 'media',
        title: `Mapear ${fallbackUntestedSkill.subjectName}`,
        rationale: `A habilidade ${fallbackUntestedSkill.skillCode} ainda está sem diagnóstico confiável.`,
        actionLabel: 'Iniciar bloco',
        href: `/resolver?subjectId=${fallbackUntestedSkill.subjectId}&autostart=1`,
      });
    } else if (!hasData) {
      studySuggestions.push({
        id: 'first-calibration',
        priority: 'media',
        title: 'Calibrar assertividade inicial',
        rationale:
          'Resolva 10 questões inéditas registrando seu nível de confiança real para liberar sugestões por disciplina.',
        actionLabel: 'Começar agora',
        href: '/resolver',
      });
    } else if (studySuggestions.length < 3) {
      studySuggestions.push({
        id: 'exam-maintenance',
        priority: 'manutencao',
        title: 'Consolidar com simulado completo',
        rationale:
          'Disciplinas testadas acima da meta e revisões em dia. Teste resistência e ritmo de prova.',
        actionLabel: 'Ver simulados',
        href: '/simulados',
      });
    }
  }

  return {
    quote,
    accuracyAnalysis: {
      hasData,
      unseenReliableTotal: overview.unseenReliableTotal,
      unseenReliableCorrect: overview.unseenReliableCorrect,
      reliableAccuracyPct,
      todayReliableTotal: todayStats.novelReliableCount,
      todayReliableCorrect: todayStats.novelCorrectCount,
      todayAccuracyPct,
      chutesCount: overview.unseenChutesCount,
      repeatedAccuracyPct,
      strongestSubject,
      weakestSubject,
      topErrorCode,
      summaryLine,
    },
    studySuggestions: studySuggestions.slice(0, 3),
  };
}
