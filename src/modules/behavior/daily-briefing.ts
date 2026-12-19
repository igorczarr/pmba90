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

const DAILY_QUOTES: ReadonlyArray<{ text: string; reference: string }> = [
  { text: 'Disciplina diária vence motivação passageira. Resolva com atenção antes de acelerar.', reference: 'Rotina de Estudo' },
  { text: 'Questão acertada no chute não é ponto garantido na prova; trate como lacuna aberta.', reference: 'Precisão Real' },
  { text: 'Leia o comando duas vezes. Muitos erros caem por "exceto", "incorreta" ou detalhe de prazo.', reference: 'Leitura de Enunciado' },
  { text: 'A revisão espaçada consolida hoje o que o cansaço da prova tenta apagar amanhã.', reference: 'Memória de Longo Prazo' },
  { text: 'Constância curta todo dia supera maratonas irregulares seguidas de abandono.', reference: 'Ritmo de Estudo' },
  { text: 'Não estude para inflar volume; estude para elevar sua taxa em questões inéditas.', reference: 'Critério de Domínio' },
  { text: 'Cada erro registrado aponta exatamente qual hábito precisa ser corrigido.', reference: 'Correção de Rota' },
  { text: 'Firmeza no básico garante pontos difíceis. Português e Direito pedem leitura literal.', reference: 'Foco PMBA' },
  { text: 'Separar o que você sabe do que você chutou é o primeiro passo para ganhar segurança.', reference: 'Autoconhecimento' },
  { text: 'Revisar antes de esquecer economiza metade do esforço de reaprender do zero.', reference: 'Retenção' },
  { text: 'Em prova objetiva, o distrator mais perigoso parece certo até a última palavra.', reference: 'Análise de Alternativas' },
  { text: 'Descanse no dia programado sem culpa; retorno consistente mantém o desempenho alto.', reference: 'Gestão de Energia' },
  { text: 'Se errou com certeza absoluta, anote o fundamento legal antes da próxima tentativa.', reference: 'Rigor na Correção' },
  { text: 'Pequenos blocos de foco absoluto constroem preparo sólido para 4h30 de prova.', reference: 'Resistência' },
  { text: 'Quem mede acerto por habilidade estuda onde o retorno por minuto é maior.', reference: 'Priorização' },
  { text: 'Elimine primeiro as alternativas impossíveis; depois compare o núcleo da regra cobrada.', reference: 'Técnica de Prova' },
  { text: 'Não confunda familiaridade com leitura repetida. Teste seu nível sempre em inéditas.', reference: 'Avaliação Honesta' },
  { text: 'Artigos, exceções e verbos de comando definem a maioria das questões jurídicas.', reference: 'Direito Aplicado' },
  { text: 'Um caderno de erros limpo vale mais que horas de releitura passiva de resumo.', reference: 'Prática Ativa' },
  { text: 'Controle o relógio no treino para não decidir sob pânico no final da prova.', reference: 'Controle de Tempo' },
  { text: 'Interpretar texto exige voltar à frase exata antes de marcar a alternativa.', reference: 'Língua Portuguesa' },
  { text: 'Em cálculos, confira unidade, proporção e pergunta final antes de confirmar.', reference: 'Exatidão' },
  { text: 'Repetir a mesma questão sem revisar a causa do erro apenas fixa o hábito errado.', reference: 'Revisão Corretiva' },
  { text: 'A evolução real aparece devagar nos dados e de repente na confiança durante o simulado.', reference: 'Constância' },
  { text: 'Estude o ponto mais fraco no início da sessão, quando sua atenção está inteira.', reference: 'Ordem de Estudo' },
  { text: 'Questões difíceis servem para expor o limite atual, não para desanimar sua rotina.', reference: 'Preparo Mental' },
  { text: 'Foco em execução: conclua a missão planejada e registre com honestidade a confiança.', reference: 'Compromisso Diário' },
  { text: 'Aprovação é resultado acumulado de centenas de decisões corretas em silêncio.', reference: 'Missão Contínua' },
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
