/**
 * Insurance, relocation and banking requests are stored as consultation requests,
 * the same record the staff inbox already reads. No separate request store exists.
 */
export type ServiceRequestTopic = 'insurance' | 'relocation' | 'banking';

export const SERVICE_REQUEST_TOPIC_LABEL: Record<ServiceRequestTopic, { ru: string; en: string; th: string }> = {
  insurance: { ru: 'Заявка на страховку', en: 'Insurance request', th: 'คำขอประกันภัย' },
  relocation: { ru: 'Заявка на переезд', en: 'Relocation request', th: 'คำขอย้ายถิ่นฐาน' },
  banking: { ru: 'Заявка по банковскому счёту', en: 'Banking request', th: 'คำขอด้านธนาคาร' },
};

// The stored request-type list is fixed by the database; the topic is carried by
// vertical_id, vertical_metadata.intent and the first line of the notes.
const STORED_REQUEST_TYPE = 'property_consultation';

export interface ServiceRequestInput {
  topic: ServiceRequestTopic;
  name: string;
  phone: string;
  email?: string;
  /** What the request is about, e.g. a provider, plan or bank name. */
  subject?: string;
  /** Lines the visitor chose or typed; shown to staff as written. */
  details?: readonly (string | null | undefined)[];
  /** Page the request was sent from. */
  entryPoint: string;
  language: string;
  metadata?: Record<string, unknown>;
}

export function buildServiceRequestPayload(input: ServiceRequestInput): Record<string, unknown> {
  const heading = SERVICE_REQUEST_TOPIC_LABEL[input.topic].ru;
  const subject = input.subject?.trim();
  const lines = [subject ? `${heading}: ${subject}` : heading, ...(input.details || [])]
    .map(line => (line || '').trim())
    .filter(Boolean);
  return {
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || null,
    request_type: STORED_REQUEST_TYPE,
    vertical_id: input.topic,
    lead_source: 'website',
    entry_point: input.entryPoint,
    preferred_language: input.language,
    vertical_metadata: { ...(input.metadata || {}), intent: input.topic, subject: subject || null },
    notes: lines.join('\n'),
    status: 'pending',
    priority: 'normal',
  };
}
