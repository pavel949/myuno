import { useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang, type LangValues } from '@/lib/i18n/pickLang';
import { ConciergeHelpSheet, type HelpTopic } from '@/components/concierge/ConciergeHelpSheet';

const REQUEST: LangValues = { ru: 'Оставить заявку', en: 'Send a request', th: 'ส่งคำขอ' };

const STEPS: readonly { title: LangValues; text: LangValues }[] = [
  { title: { ru: 'Опишите, что нужно', en: 'Tell us what you need', th: 'บอกสิ่งที่คุณต้องการ' }, text: { ru: 'Даты, район, бюджет и пожелания.', en: 'Dates, area, budget and wishes.', th: 'วันที่ ย่าน งบประมาณ และความต้องการ' } },
  { title: { ru: 'Команда уточнит условия', en: 'The team confirms the details', th: 'ทีมงานยืนยันรายละเอียด' }, text: { ru: 'Проверим наличие и итоговую стоимость.', en: 'We check availability and the final price.', th: 'เราตรวจสอบที่ว่างและราคาสุดท้าย' } },
  { title: { ru: 'Вы подтверждаете', en: 'You confirm', th: 'คุณยืนยัน' }, text: { ru: 'Бронь действует после вашего подтверждения.', en: 'The booking holds once you confirm it.', th: 'การจองมีผลเมื่อคุณยืนยัน' } },
];

/** Request band: a human-assisted path, with no instant confirmation, price or availability promise. */
export function HomeAssistBand({ id, title, text, steps = false }: { id: string; title: LangValues; text: LangValues; steps?: boolean }) {
  const { language } = useLanguage();
  const t = (v: LangValues) => pickLang(language, v);
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  return <section className="home-assist home-container" aria-labelledby={id}>
    <div className="home-assist-band">
      <div className="home-assist-copy">
        <h2 id={id}>{t(title)}</h2>
        <p>{t(text)}</p>
        <button type="button" className="ds-focus home-assist-action" onClick={() => { setUsed(true); setOpen(true); }}>
          <MessageCircle size={18} aria-hidden="true" />{t(REQUEST)}
        </button>
      </div>
      {steps && <ol className="home-assist-steps">{STEPS.map((step, index) => <li key={index}>
        <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <div><h3>{t(step.title)}</h3><p>{t(step.text)}</p></div>
      </li>)}</ol>}
    </div>
    {/* Mounted on first use: the sheet reads the session only when a visitor asks for help. */}
    {used && <ConciergeHelpSheet open={open} onOpenChange={setOpen} topic="general" sourceData={{ source: `home:${id}` }} />}
  </section>;
}

/** Last rail item: turns an unfinished browse into a request to the team. */
export function HomeAskCard({ topic, source, title }: { topic: HelpTopic; source: string; title: LangValues }) {
  const { language } = useLanguage();
  const t = (v: LangValues) => pickLang(language, v);
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  return <div className="home-ask-card">
    <MessageCircle size={24} aria-hidden="true" />
    <h3>{t(title)}</h3>
    <p>{t({ ru: 'Опишите, что вы ищете, — команда подберёт варианты и уточнит условия.', en: 'Tell us what you are looking for and the team will suggest options and confirm the terms.', th: 'บอกสิ่งที่คุณมองหา ทีมงานจะแนะนำตัวเลือกและยืนยันเงื่อนไข' })}</p>
    <button type="button" className="ds-focus home-ask-action" onClick={() => { setUsed(true); setOpen(true); }}>{t(REQUEST)}<ArrowRight size={16} aria-hidden="true" /></button>
    {used && <ConciergeHelpSheet open={open} onOpenChange={setOpen} topic={topic} sourceData={{ source }} />}
  </div>;
}
