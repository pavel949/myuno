import { useId, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ResponsiveModal } from '@/components/ui/responsive-modal';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { consultationIntakeErrorCopy, createConsultationIntakeAttempt } from '@/lib/consultationIntake';
import { contactIntakeSchema } from '@/lib/crm/validation';
import { pickLang } from '@/lib/i18n/pickLang';
import { buildServiceRequestPayload, SERVICE_REQUEST_TOPIC_LABEL, type ServiceRequestTopic } from '@/lib/requests/serviceRequest';

/** Saves an insurance, relocation or banking request for the staff inbox. Not a booking or a payment. */
export function ServiceRequestSheet({ topic, subject, details, entryPoint, metadata, onClose }: {
  topic: ServiceRequestTopic;
  subject?: string;
  details?: readonly (string | null | undefined)[];
  entryPoint: string;
  metadata?: Record<string, unknown>;
  onClose: () => void;
}) {
  const { user, isLoading } = useAuth();
  const { language } = useLanguage();
  const queryClient = useQueryClient();
  const fieldId = useId();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const sending = useRef(false);
  // An uncertain outcome is never replayed: a second insert would duplicate the request.
  const [intake] = useState(() => createConsultationIntakeAttempt({ allowUncertainRetry: false }));
  const t = (ru: string, en: string, th: string) => pickLang(language, { ru, en, th });
  const close = () => { if (!sending.current) onClose(); };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending.current || receipt || isLoading) return;
    const contact = contactIntakeSchema.safeParse({ name, phone });
    if (!contact.success) {
      setError(t('Укажите имя и действительный телефон.', 'Enter your name and a valid phone number.', 'กรอกชื่อและหมายเลขโทรศัพท์ที่ถูกต้อง'));
      return;
    }
    sending.current = true;
    setSubmitting(true);
    setError('');
    try {
      const saved = await intake.submit(supabase, buildServiceRequestPayload({
        topic, subject, entryPoint, language, metadata,
        name: contact.data.name, phone: contact.data.phone,
        details: [...(details || []), notes],
      }), user?.id);
      setReceipt(saved.id);
      queryClient.invalidateQueries({ queryKey: ['admin-inbox'] });
      queryClient.invalidateQueries({ queryKey: ['admin-consultations'] });
      if (user?.id) queryClient.invalidateQueries({ queryKey: ['me-requests', user.id] });
    } catch (cause) {
      setError(pickLang(language, consultationIntakeErrorCopy(cause)));
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveModal open onOpenChange={open => { if (!open) close(); }}
      title={pickLang(language, SERVICE_REQUEST_TOPIC_LABEL[topic])} description={subject} size="sm">
      {receipt ? (
        <div className="space-y-4">
          <div role="status" className="space-y-2">
            <p className="font-semibold">{t('Заявка сохранена в myUNO', 'Request saved in myUNO', 'บันทึกคำขอใน myUNO แล้ว')}</p>
            <p className="break-all text-sm text-muted-foreground">{t('Номер заявки', 'Request ID', 'หมายเลขคำขอ')} {receipt}</p>
          </div>
          <Button type="button" variant="outline" onClick={close}>{t('Закрыть', 'Close', 'ปิด')}</Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit} aria-busy={submitting}>
          <p className="text-sm text-muted-foreground">
            {t('Заявку получит команда myUNO. Это не оформление услуги и не оплата.', 'The myUNO team will review your request. This does not order a service or charge you.', 'ทีม myUNO จะตรวจสอบคำขอ ไม่ใช่การสั่งบริการและไม่มีการเรียกเก็บเงิน')}
          </p>
          <div className="space-y-2">
            <Label htmlFor={`${fieldId}-name`}>{t('Имя', 'Name', 'ชื่อ')}</Label>
            <Input id={`${fieldId}-name`} autoComplete="name" value={name} onChange={event => setName(event.target.value)}
              required maxLength={120} disabled={submitting} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${fieldId}-phone`}>{t('Телефон или WhatsApp', 'Phone or WhatsApp', 'โทรศัพท์หรือ WhatsApp')}</Label>
            <Input id={`${fieldId}-phone`} type="tel" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)}
              required maxLength={40} disabled={submitting} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${fieldId}-notes`}>{t('Ваш вопрос (необязательно)', 'Your question (optional)', 'คำถามของคุณ (ไม่จำเป็น)')}</Label>
            <Textarea id={`${fieldId}-notes`} value={notes} onChange={event => setNotes(event.target.value)}
              rows={3} maxLength={1000} disabled={submitting} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-auto min-h-11 w-full whitespace-normal" disabled={isLoading || submitting}>
            {submitting ? t('Отправляем…', 'Sending…', 'กำลังส่ง…') : t('Отправить заявку', 'Send request', 'ส่งคำขอ')}
          </Button>
        </form>
      )}
    </ResponsiveModal>
  );
}
