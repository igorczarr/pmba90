'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, MessageCircle, Share2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics/tracker';
import { renderShareCardPng } from '@/lib/share-card-canvas';
import {
  buildShareCardText,
  type ShareCardPayload,
  type ShareCardTextResult,
} from '@/lib/share-card-text';
import { useAffiliateReferralUrl } from './use-affiliate-referral-url';

export interface ShareCardModalProps {
  payload: ShareCardPayload | null;
  onClose: () => void;
}

export function ShareCardModal({ payload, onClose }: ShareCardModalProps) {
  const meta = useMemo(
    () => (payload ? buildShareCardText(payload) : null),
    [payload]
  );

  if (!payload || !meta) return null;

  return (
    <ShareCardDialog
      key={`${payload.kind}:${meta.filename}:${meta.text.length}`}
      payload={payload}
      meta={meta}
      onClose={onClose}
    />
  );
}

function ShareCardDialog({
  payload,
  meta,
  onClose,
}: {
  payload: ShareCardPayload;
  meta: ShareCardTextResult;
  onClose: () => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pngBlob, setPngBlob] = useState<Blob | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(true);
  const [copied, setCopied] = useState(false);
  const [customText, setCustomText] = useState<string | null>(null);
  const [includeRef, setIncludeRef] = useState(true);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const referralUrl = useAffiliateReferralUrl(true);

  const effectiveMeta = useMemo(
    () =>
      buildShareCardText(payload, {
        referralUrl: includeRef ? referralUrl : null,
      }),
    [payload, includeRef, referralUrl]
  );

  useEffect(() => {
    let cancelled = false;
    void renderShareCardPng(payload)
      .then((res) => {
        if (cancelled) return;
        setPreviewUrl(res.dataUrl);
        setPngBlob(res.blob);
      })
      .catch(() => {
        if (cancelled) return;
        setRenderError('Não foi possível gerar a imagem neste dispositivo.');
      })
      .finally(() => {
        if (!cancelled) setGenerating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [payload]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const currentText = (customText ?? effectiveMeta.text).trim() || effectiveMeta.text;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(currentText)}`;

  function handleDownload() {
    if (!previewUrl) return;
    const anchor = document.createElement('a');
    anchor.href = previewUrl;
    anchor.download = meta.filename;
    anchor.click();
    setShareNote('Imagem PNG baixada.');
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(currentText);
      setCopied(true);
      trackEvent('share_card_shared', {
        kind: payload.kind,
        channel: 'copy',
        with_referral: Boolean(includeRef && referralUrl),
      });
      setShareNote('Texto copiado para a área de transferência.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareNote('Não foi possível copiar automaticamente.');
    }
  }

  async function handleNativeShare() {
    if (typeof navigator === 'undefined' || !navigator.share) {
      await handleCopy();
      return;
    }

    try {
      if (pngBlob && typeof File !== 'undefined') {
        const file = new File([pngBlob], meta.filename, { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: meta.title,
            text: currentText,
            files: [file],
          });
          return;
        }
      }
      await navigator.share({ title: meta.title, text: currentText });
    } catch (err) {
      if (!(err instanceof Error) || err.name !== 'AbortError') {
        setShareNote('Não foi possível abrir o compartilhamento nativo.');
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compartilhar registro PMBA90"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E28]/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto border border-[var(--border-strong)] bg-[var(--surface)] surface-elevated">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
          <div className="space-y-0.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent)]">
              Compartilhar progresso
            </p>
            <h2 className="text-base font-semibold tracking-tight">{meta.title}</h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Fechar compartilhamento"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-5">
          <div className="md:col-span-6 space-y-2">
            <div className="aspect-[4/5] w-full border border-[var(--border)] bg-[#182D3B] flex items-center justify-center overflow-hidden">
              {generating && (
                <p className="font-mono text-xs text-[#D8C9AB]">
                  Gerando card PNG…
                </p>
              )}
              {!generating && renderError && (
                <p className="px-4 text-center text-xs text-[#F1EFE7]">
                  {renderError}
                </p>
              )}
              {!generating && !renderError && previewUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt={meta.title}
                  className="h-full w-full object-contain"
                />
              )}
            </div>
            <p className="font-mono text-[11px] text-[var(--fg-muted)]">
              1080×1350 px · formato 4:5 pronto para WhatsApp e redes sociais.
            </p>
          </div>

          <div className="md:col-span-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <label
                htmlFor="share-card-text"
                className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]"
              >
                Texto da publicação
              </label>
              <textarea
                id="share-card-text"
                value={customText ?? effectiveMeta.text}
                onChange={(e) => setCustomText(e.target.value)}
                rows={7}
                className="w-full rounded-none border border-[var(--border-strong)] bg-[var(--bg)] p-3 text-xs leading-relaxed text-[var(--fg)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              />
              {referralUrl && (
                <label className="flex items-center gap-2 text-[11px] text-[var(--fg-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeRef}
                    onChange={(e) => {
                      setIncludeRef(e.target.checked);
                      setCustomText(null);
                    }}
                    className="accent-[var(--accent)]"
                  />
                  <span>Incluir meu link de indicação (-R$ 20 / 35% comissão)</span>
                </label>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={!previewUrl || generating}
                  onClick={handleDownload}
                >
                  <Download className="h-3.5 w-3.5" />
                  Baixar PNG
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleNativeShare()}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Compartilhar
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCopy()}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Copiado' : 'Copiar texto'}
                </Button>
              </div>
              {shareNote && (
                <p className="font-mono text-[11px] text-[var(--success)]">
                  {shareNote}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
