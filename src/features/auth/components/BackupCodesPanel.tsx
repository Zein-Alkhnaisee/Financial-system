import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, cx } from '@/ui';
import './backupCodes.print.css';

interface BackupCodesPanelProps {
  codes: string[];
  /** muted: خلفية سطح ثانوي (داخل النوافذ). plain: بطاقة بحد (شاشة الإعداد) */
  variant?: 'plain' | 'muted';
}

/** شبكة الأكواد مع نسخ وتنزيل ملف نصي وطباعة. تُستخدم في أول دخول وفي نافذة الملف الشخصي */
export function BackupCodesPanel({ codes, variant = 'plain' }: BackupCodesPanelProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function download() {
    const text = `${t('twoFactor.backupCodes.fileHeader')}\n\n${codes.join('\n')}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reemlink-backup-codes.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="flex flex-col gap-3">
      <ul
        dir="ltr"
        aria-label={t('twoFactor.backupCodes.listLabel')}
        className={cx(
          'backup-codes-print m-0 grid list-none grid-cols-1 gap-x-6 gap-y-2.5 rounded-sm p-4 font-mono text-xs/5 tracking-wider text-heading sm:grid-cols-2 sm:gap-x-8',
          variant === 'muted' ? 'bg-surface-2' : 'border border-border bg-surface',
        )}
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={copy}>
          {copied ? t('twoFactor.backupCodes.copied') : t('twoFactor.backupCodes.copy')}
        </Button>
        <Button variant="secondary" size="sm" onClick={download}>
          {t('twoFactor.backupCodes.download')}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => window.print()}>
          {t('twoFactor.backupCodes.print')}
        </Button>
      </div>
    </div>
  );
}
