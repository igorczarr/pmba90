export type AIValidationLevel = 'A' | 'B' | 'C';

export interface QuestionExplanationInput {
  stem: string;
  options: Array<{ letter: string; text: string }>;
  correctLetter: string;
  subjectName: string;
  skillName: string;
}

export interface QuestionExplanationOutput {
  objectiveExplanation: string;
  deepExplanation: string;
  resolutionStrategy: string;
  trapAnalysis: string;
  distractorAnalyses: Record<string, string>;
}

export interface QuestionGenerationInput {
  boardStyle: 'FCC' | 'AOCP';
  subjectSlug: string;
  skillCode: string;
  skillName: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  referenceExcerpt: string;
}

export interface AIProvider {
  readonly providerName: string;
  readonly enabled: boolean;
  explainQuestion(input: QuestionExplanationInput): Promise<QuestionExplanationOutput>;
  generateDraftQuestion(input: QuestionGenerationInput): Promise<unknown>;
}

export class DisabledAIProvider implements AIProvider {
  readonly providerName = 'deterministic-offline';
  readonly enabled = false;

  async explainQuestion(): Promise<QuestionExplanationOutput> {
    throw new Error(
      'Camada de IA desabilitada no Milestone 1 (núcleo determinístico ativo). Configure o provedor na Fase 3–4.'
    );
  }

  async generateDraftQuestion(): Promise<unknown> {
    throw new Error(
      'Gerador de questões inéditas por IA entra na Fase 4. Use o importador JSON ou extrator PyMuPDF no Milestone 1.'
    );
  }
}
