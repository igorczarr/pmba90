export type ErrorCode =
  | 'E1'
  | 'E2'
  | 'E3'
  | 'E4'
  | 'E5'
  | 'E6'
  | 'E7'
  | 'E8'
  | 'E9';

export interface ErrorTaxonomyItem {
  code: ErrorCode;
  label: string;
  description: string;
  intervention: string;
}

export const ERROR_TAXONOMY: Record<ErrorCode, ErrorTaxonomyItem> = {
  E1: {
    code: 'E1',
    label: 'Desconhecimento',
    description: 'Não conhecia a regra, conceito ou norma cobrada.',
    intervention: 'Reconstruir o conceito-base com exemplos comentados.',
  },
  E2: {
    code: 'E2',
    label: 'Esquecimento',
    description: 'Já dominou em outro momento, mas falhou ao recuperar.',
    intervention: 'Reforçar ciclo de recuperação espaçada (FSRS).',
  },
  E3: {
    code: 'E3',
    label: 'Interpretação',
    description: 'Compreendeu mal o enunciado ou o comando da questão.',
    intervention: 'Treinar leitura analítica e marcação de comandos.',
  },
  E4: {
    code: 'E4',
    label: 'Confusão conceitual',
    description: 'Misturou conceitos ou institutos semelhantes.',
    intervention: 'Elaborar quadro comparativo contrastando os institutos.',
  },
  E5: {
    code: 'E5',
    label: 'Procedimento / cálculo',
    description: 'Sabia o conceito, mas errou a execução passo a passo.',
    intervention: 'Praticar sequências de resolução em etapas guiadas.',
  },
  E6: {
    code: 'E6',
    label: 'Desatenção',
    description: 'Erro evitável por leitura apressada de exceto/incorreta/unidade.',
    intervention: 'Aplicar checklist de conferência antes de confirmar.',
  },
  E7: {
    code: 'E7',
    label: 'Gestão de tempo',
    description: 'Demorou além do esperado ou respondeu sob pressão de tempo.',
    intervention: 'Treino cronometrado com limite rígido por questão.',
  },
  E8: {
    code: 'E8',
    label: 'Excesso de confiança',
    description: 'Respondeu com certeza máxima, mas o fundamento estava errado.',
    intervention: 'Calibrar certeza exigindo justificativa objetiva antes de marcar.',
  },
  E9: {
    code: 'E9',
    label: 'Acerto por chute',
    description: 'Acertou sem segurança real; não conta como domínio.',
    intervention: 'Manter a habilidade na fila ativa de revisão e verificar fundamento.',
  },
};

export interface DiagnosisSuggestionInput {
  isCorrect: boolean;
  confidenceLevel: number;
  durationSeconds: number;
  expectedSeconds: number;
  priorCorrectCountOnSkill: number;
}

export interface SuggestedDiagnosis {
  errorCode: ErrorCode;
  isPrimary: boolean;
  reason: string;
}

export function suggestErrorDiagnoses(
  input: DiagnosisSuggestionInput
): SuggestedDiagnosis[] {
  const suggestions: SuggestedDiagnosis[] = [];

  if (input.isCorrect) {
    if (input.confidenceLevel <= 1) {
      suggestions.push({
        errorCode: 'E9',
        isPrimary: true,
        reason: 'Acerto com nível de confiança 1 (Chute).',
      });
    }
    return suggestions;
  }

  if (input.confidenceLevel >= 4) {
    suggestions.push({
      errorCode: 'E8',
      isPrimary: true,
      reason: 'Erro cometido com confiança máxima (nível 4).',
    });
  } else if (input.confidenceLevel === 3) {
    suggestions.push({
      errorCode: 'E4',
      isPrimary: true,
      reason: 'Erro com confiança razoável indica possível confusão entre conceitos.',
    });
  } else if (input.priorCorrectCountOnSkill > 0) {
    suggestions.push({
      errorCode: 'E2',
      isPrimary: true,
      reason: 'Já houve acertos anteriores nesta habilidade — provável esquecimento.',
    });
  } else {
    suggestions.push({
      errorCode: 'E1',
      isPrimary: true,
      reason: 'Baixa confiança sem acertos prévios na habilidade.',
    });
  }

  if (
    input.expectedSeconds > 0 &&
    input.durationSeconds > input.expectedSeconds * 1.8
  ) {
    suggestions.push({
      errorCode: 'E7',
      isPrimary: false,
      reason: `Tempo gasto (${input.durationSeconds}s) excedeu 1,8× o esperado (${input.expectedSeconds}s).`,
    });
  }

  return suggestions;
}
