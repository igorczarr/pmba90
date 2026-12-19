import { ExamRunner } from '@/components/exams/exam-runner';

export const dynamic = 'force-dynamic';

export default async function SimuladoAttemptPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  return <ExamRunner initialAttemptId={attemptId} />;
}
