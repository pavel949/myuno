import { supabase } from '@/integrations/supabase/client';
import { typedFrom, untypedRpc } from '@/lib/untypedTables';
import { LEAD_STATUS_BUCKETS, LEAD_STATUS_NEW, type InboxStatusBucket } from '@/config/leadStatus';
import { APP_ROUTES } from '@/lib/config/routes';
import { listingApplicationSummary } from '@/lib/listing/listingApplicationPayload';

export type InboxSource = 'partner_applications' | 'listing_applications' | 'consultation_requests' | 'nb_leads' | 'property_inquiries' | 'help_requests' | 'service_orders' | 'property_management_requests' | 'lead_magnet_submissions';

export type InboxStatus = InboxStatusBucket;

const MARKETPLACE_SERVICE_TYPE = 'marketplace';

export const INBOX_SOURCES: readonly InboxSource[] = ['partner_applications', 'listing_applications', 'consultation_requests', 'nb_leads', 'property_inquiries', 'help_requests', 'service_orders', 'property_management_requests', 'lead_magnet_submissions'];
export function isInboxSource(value: string | null): value is InboxSource {
  return INBOX_SOURCES.some(source => source === value);
}
export function isInboxRequestId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}
export function inboxRequestHref(source: InboxSource, id: string) {
  return `${APP_ROUTES.ADMIN_INBOX}?${new URLSearchParams({ source, request: id })}`;
}

// Explicit display projections, not a new request model. RLS and the existing
// admin route remain authoritative; an ID is only a selection, never a grant.
export const INBOX_DETAIL_FIELDS: Record<InboxSource, readonly (readonly [string, string, string])[]> = {
  partner_applications: [['business_name', 'Business', 'Компания'], ['contact_name', 'Contact', 'Контактное лицо'], ['contact_email', 'Email', 'Email'], ['contact_phone', 'Phone', 'Телефон'], ['business_category', 'Category', 'Категория'], ['business_description', 'Description', 'Описание'], ['notes', 'Notes', 'Заметки']],
  listing_applications: [['applicant_name', 'Name', 'Имя'], ['applicant_email', 'Email', 'Email'], ['applicant_phone', 'Phone', 'Телефон'], ['listing_type', 'Listing type', 'Тип объявления'], ['property_type', 'Property type', 'Тип жилья'], ['service_category', 'Service category', 'Категория услуги'], ['product_category', 'Product category', 'Категория товара'], ['draft:offer', 'Offer', 'Что размещают'], ['draft:title', 'Title', 'Название'], ['draft:group_key', 'Service group', 'Раздел услуг'], ['draft:category_key', 'Category', 'Категория'], ['draft:subcategory_key', 'Subcategory', 'Подкатегория'], ['estimated_price', 'Price', 'Цена'], ['currency', 'Currency', 'Валюта'], ['draft:price_unit', 'Price unit', 'Единица цены'], ['city', 'City', 'Город'], ['district', 'District', 'Район'], ['draft:districts_served', 'Districts served', 'Районы работы'], ['draft:departure_point', 'Departure point', 'Место отправления'], ['address', 'Address', 'Адрес'], ['admin_notes', 'Notes', 'Заметки'], ['rejection_reason', 'Rejection reason', 'Причина отклонения']],
  consultation_requests: [['name', 'Name', 'Имя'], ['email', 'Email', 'Email'], ['phone', 'Phone', 'Телефон'], ['request_type', 'Request type', 'Тип обращения'], ['vertical_id', 'Service', 'Направление'], ['notes', 'Client notes', 'Пожелания клиента'], ['admin_notes', 'Admin notes', 'Внутренние заметки']],
  nb_leads: [['full_name', 'Name', 'Имя'], ['email', 'Email', 'Email'], ['phone', 'Phone', 'Телефон'], ['project_id', 'Project ID', 'ID проекта'], ['source', 'Source', 'Источник'], ['message', 'Message', 'Сообщение']],
  help_requests: [['subject', 'Subject', 'Тема'], ['topic', 'Category', 'Категория'], ['urgency', 'Urgency', 'Срочность'], ['message', 'Message', 'Сообщение'], ['contact_email', 'Customer email', 'Email клиента'], ['contact_phone', 'Customer phone', 'Телефон клиента'], ['preferred_channel', 'Preferred channel', 'Канал связи'], ['language', 'Language', 'Язык'], ['source_page', 'Source page', 'Страница'], ['source_route', 'Source route', 'Маршрут']],
  service_orders: [['order_number', 'Reference', 'Номер'], ['service_name', 'Service', 'Услуга'], ['scheduled_at', 'Requested time', 'Запрошенное время'], ['guest_name', 'Customer', 'Клиент'], ['guest_phone', 'Customer phone', 'Телефон клиента'], ['notes', 'Request details', 'Детали заявки']],
  property_management_requests: [['requester_id', 'Requester ID', 'ID заявителя'], ['requester_email', 'Requester email', 'Email заявителя'], ['requester_type', 'Requester type', 'Тип заявителя'], ['target_email', 'Recipient email', 'Email получателя'], ['property_id', 'Property ID', 'ID объекта'], ['message', 'Request', 'Запрос'], ['workflow_status', 'Invitation status', 'Статус приглашения']],
  lead_magnet_submissions: [['full_name', 'Name', 'Имя'], ['email', 'Email', 'Email'], ['phone', 'Phone', 'Телефон'], ['whatsapp', 'WhatsApp', 'WhatsApp'], ['magnet_slug', 'Magnet', 'Лид-магнит'], ['context_type', 'Context', 'Контекст'], ['context_slug', 'Context reference', 'Контекст'], ['business_name', 'Business', 'Компания'], ['business_type', 'Business type', 'Тип компании'], ['services_requested', 'Requested services', 'Услуги'], ['business_note', 'Request details', 'Детали заявки'], ['notes', 'Notes', 'Заметки']],
  property_inquiries: [['name', 'Name', 'Имя'], ['email', 'Email', 'Email'], ['phone', 'Phone', 'Телефон'], ['property_id', 'Property ID', 'ID объекта'], ['check_in', 'Check-in', 'Заезд'], ['check_out', 'Check-out', 'Выезд'], ['guests', 'Guests', 'Гости'], ['message', 'Message', 'Сообщение']],
};
const DRAFT_FIELD_PREFIX = 'draft:';
export async function fetchInboxRequest(source: InboxSource, id: string): Promise<Record<string, unknown> | null> {
  if (!isInboxSource(source) || !isInboxRequestId(id)) throw new Error('Invalid request selection');
  // `draft:*` entries are answers read from the saved application, not columns.
  const fields = ['id', 'status', 'created_at', ...INBOX_DETAIL_FIELDS[source].map(([field]) => field).filter(field => !field.startsWith(DRAFT_FIELD_PREFIX))];
  if (source === 'property_management_requests') {
    for (const key of ['workflow_status', 'requester_email']) fields.splice(fields.indexOf(key), 1);
    fields.push('inbox_acknowledged_at', 'request_type');
  }
  if (source === 'lead_magnet_submissions') {
    for (const key of ['business_name', 'business_type', 'services_requested', 'business_note']) fields.splice(fields.indexOf(key), 1);
    fields.push('context_payload', 'nb_lead_id');
  }
  if (source === 'listing_applications') fields.push('draft_data');
  if (source === 'consultation_requests') fields.push('vertical_metadata');
  if (source === 'service_orders') fields.push('service_type');
  const query = source === 'help_requests' || source === 'property_management_requests' || source === 'lead_magnet_submissions'
    ? typedFrom('help_requests').select(fields.join(','))
    : supabase.from(source).select(fields.join(','));
  let exact = query.eq('id', id);
  if (source === 'property_management_requests') exact = exact.eq('request_type', 'request_management');
  if (source === 'lead_magnet_submissions') exact = exact.is('nb_lead_id', null);
  const { data, error } = await (source === 'service_orders' ? exact.eq('service_type', MARKETPLACE_SERVICE_TYPE) : exact).maybeSingle();
  if (error) throw error;
  const record: unknown = data;
  if (record === null) return null;
  if (typeof record !== 'object' || Array.isArray(record) || !('id' in record) || record.id !== id) throw new Error('Request identity mismatch');
  if (source === 'service_orders' && (!('service_type' in record) || record.service_type !== MARKETPLACE_SERVICE_TYPE)) throw new Error('Request type mismatch');
  const row = record as Record<string, unknown>;
  if (source === 'property_management_requests') {
    if (row.request_type !== 'request_management') return null;
    const contact = await untypedRpc('admin_management_request_email', { p_id: id });
    if (contact.error) throw contact.error;
    return { ...row, requester_email: contact.data, workflow_status: row.status, status: row.status === 'pending' && row.inbox_acknowledged_at ? 'in_progress' : row.status };
  }
  if (source === 'lead_magnet_submissions') {
    if (row.nb_lead_id != null) return null;
    const { context_payload: payload, ...columns } = row;
    const context = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload as Record<string, unknown> : {};
    return { ...columns, business_name: context.business_name, business_type: context.business_type,
      services_requested: Array.isArray(context.services_requested) ? context.services_requested.filter(v => typeof v === 'string').join(', ') : null,
      business_note: context.note };
  }
  if (source !== 'listing_applications') return row;
  const { draft_data: draftData, ...columns } = row;
  const answers = Object.fromEntries(Object.entries(listingApplicationSummary(draftData)).map(([key, value]) => [DRAFT_FIELD_PREFIX + key, value]));
  return { ...columns, ...answers };
}

export interface InboxItem {
  id: string;
  source: InboxSource;
  status: InboxStatus | 'other';
  rawStatus: string;
  createdAt: string;
  title: string;
  subtitle: string | null;
  contact: string | null;
  href: string;
  vertical?: string | null;
}

const LISTING_STATUSES = ['draft', 'pending', 'under_review', 'approved', 'rejected', 'revision_requested'];
const HELP_STATUSES: Record<InboxStatus, string[]> = {
  new: ['new'], in_progress: ['triaged', 'in_progress', 'waiting_user'], closed: ['closed', 'spam'], escalated: [],
};
const SERVICE_STATUSES: Record<InboxStatus, string[]> = {
  new: ['pending'], in_progress: ['assigned', 'in_progress'], closed: ['completed', 'cancelled'], escalated: [],
};
const MANAGEMENT_STATUSES: Record<InboxStatus, string[]> = { new: ['pending'], in_progress: ['in_progress'], closed: ['accepted', 'declined', 'expired', 'cancelled'], escalated: [] };
const MAGNET_STATUSES: Record<InboxStatus, string[]> = { new: ['new'], in_progress: ['enriched', 'contacted', 'qualified'], closed: ['converted', 'spam', 'archived'], escalated: [] };
function storedStatuses(source: InboxSource, bucket: InboxStatus) {
  if (source === 'property_management_requests') return MANAGEMENT_STATUSES[bucket];
  if (source === 'lead_magnet_submissions') return MAGNET_STATUSES[bucket];
  if (source === 'help_requests') return HELP_STATUSES[bucket];
  if (source === 'service_orders') return SERVICE_STATUSES[bucket];
  const statuses = bucket === 'new' ? LEAD_STATUS_NEW : LEAD_STATUS_BUCKETS[bucket];
  return source === 'listing_applications' ? statuses.filter(status => LISTING_STATUSES.includes(status)) : statuses;
}
export function inboxStatusForStoredValue(source: InboxSource, raw: string | null): InboxStatus | 'other' {
  // Match the server predicates exactly. Domain-specific, padded and differently
  // cased statuses remain visible under All instead of being relabelled New.
  if (raw === null && !['listing_applications', 'help_requests', 'service_orders', 'property_management_requests', 'lead_magnet_submissions'].includes(source)) return 'new';
  for (const bucket of ['new', 'closed', 'escalated', 'in_progress'] as const) {
    if (raw !== null && storedStatuses(source, bucket).includes(raw)) return bucket;
  }
  return 'other';
}

export async function fetchInbox(source: InboxSource, page: number, status: InboxStatus | 'all', search = '') {
  const fields: Record<InboxSource, string[]> = {
    help_requests: ['subject', 'topic', 'contact_email', 'contact_phone'],
    service_orders: ['order_number', 'service_name', 'service_name_ru'],
    partner_applications: ['business_name', 'contact_name', 'contact_email', 'business_category'], listing_applications: ['applicant_name', 'applicant_email', 'service_category', 'product_category', 'property_type'],
    consultation_requests: ['name', 'email', 'request_type', 'vertical_id'], nb_leads: ['full_name', 'email', 'phone'], property_inquiries: ['name', 'email', 'phone', 'message'],
    property_management_requests: ['target_email', 'requester_type', 'message'], lead_magnet_submissions: ['full_name', 'email', 'phone', 'whatsapp', 'magnet_slug', 'context_slug'],
  };
  const term = search.trim().replace(/[,%()_*\\"]/g, ' ').trim().slice(0, 120);
  const searchClauses = fields[source].map(field => field + '.ilike.%' + term + '%');
  if ((['help_requests', 'service_orders', 'property_management_requests', 'lead_magnet_submissions'].includes(source)) && isInboxRequestId(term)) searchClauses.unshift('id.eq.' + term.toLowerCase());
  if (source === 'listing_applications' && ['property', 'service', 'product'].includes(term)) searchClauses.push('listing_type.eq.' + term);
  const text = term ? 'or(' + searchClauses.join(',') + ')' : '';
  const statuses = status === 'all' ? [] : storedStatuses(source, status).filter(Boolean);
  const hasExplicitStatuses = ['listing_applications', 'help_requests', 'service_orders', 'property_management_requests', 'lead_magnet_submissions'].includes(source);
  if (status !== 'all' && hasExplicitStatuses && statuses.length === 0) return { items: [] as InboxItem[], total: 0 };
  const state = status === 'all' ? '' : 'or(status.in.(' + statuses.join(',') + ')' + (status === 'new' && !hasExplicitStatuses ? ',status.is.null,status.eq.""' : '') + ')';
  const expression = state && text ? 'and(' + state + ',' + text + ')' : state || text;
  const filter = <T,>(apply: (expression: string) => T, all: () => T) => expression ? apply(expression) : all();
  const start = Math.max(0, page) * 50;
  if (source === 'property_management_requests' || source === 'lead_magnet_submissions') {
    const management = source === 'property_management_requests';
    const projection = management
      ? 'id,status,created_at,request_type,requester_type,target_email,message,inbox_acknowledged_at'
      : 'id,status,created_at,full_name,email,phone,whatsapp,magnet_slug,context_slug,nb_lead_id';
    let query = typedFrom(source).select(projection, { count: 'exact' });
    query = management ? query.eq('request_type', 'request_management') : query.is('nb_lead_id', null);
    // Pending is a business state; acknowledging it in Inbox never accepts the invitation.
    if (management && (status === 'new' || status === 'in_progress')) {
      query = query.eq('status', 'pending');
      query = status === 'new' ? query.is('inbox_acknowledged_at', null) : query.not('inbox_acknowledged_at', 'is', null);
      if (text) query = query.or(text);
    } else if (expression) query = query.or(expression);
    type Row = { id: string; status: string; created_at: string; request_type?: string; requester_type?: string; target_email?: string; message?: string; inbox_acknowledged_at?: string | null; full_name?: string; email?: string; phone?: string; whatsapp?: string; magnet_slug?: string; context_slug?: string; nb_lead_id?: string | null };
    const { data, count, error } = await query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + 49) as { data: Row[] | null; count: number | null; error: unknown };
    if (error) throw error;
    if (count === null) throw new Error('Application count unavailable');
    if (data?.some(row => management ? row.request_type !== 'request_management' : row.nb_lead_id != null)) throw new Error('Request type mismatch');
    return { total: count, items: (data ?? []).map((row): InboxItem => {
      const raw = management && row.status === 'pending' && row.inbox_acknowledged_at ? 'in_progress' : row.status;
      return { id: row.id, source, rawStatus: raw, status: inboxStatusForStoredValue(source, raw), createdAt: row.created_at,
        title: management ? 'Management request' : row.full_name || row.magnet_slug || 'Lead magnet',
        subtitle: management ? row.message?.slice(0, 80) || row.requester_type || null : row.magnet_slug || row.context_slug || null,
        contact: management ? null : row.email || row.phone || row.whatsapp || null, href: inboxRequestHref(source, row.id) };
    }) };
  }
  if (source === 'help_requests') {
    // The canonical Help table predates generated types. RLS remains authoritative.
    const query = typedFrom('help_requests').select('id,status,created_at,subject,topic,urgency', { count: 'exact' });
    const { data, count, error } = await (expression ? query.or(expression) : query)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + 49) as {
        data: { id: string; status: string; created_at: string; subject: string | null; topic: string; urgency: string }[] | null;
        count: number | null;
        error: unknown;
      };
    if (error) throw error;
    if (count === null) throw new Error('Application count unavailable');
    return {
      items: (data ?? []).map((row): InboxItem => ({
        id: row.id, source: 'help_requests', rawStatus: row.status,
        status: inboxStatusForStoredValue('help_requests', row.status),
        createdAt: row.created_at, title: row.subject || row.topic,
        subtitle: row.topic, contact: null, href: inboxRequestHref('help_requests', row.id),
        vertical: row.urgency,
      })),
      total: count,
    };
  }
  if (source === 'service_orders') {
    // Exclude unrelated stay/staff orders. The operator queue is a read-only
    // projection of marketplace requests, under the existing admin gate and RLS.
    const query = supabase.from('service_orders')
      .select('id, status, created_at, service_type, order_number, service_name', { count: 'exact' })
      .eq('service_type', MARKETPLACE_SERVICE_TYPE);
    const { data, count, error } = await (expression ? query.or(expression) : query)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + 49);
    if (error) throw error;
    if (count === null) throw new Error('Application count unavailable');
    if (data?.some(row => row.service_type !== MARKETPLACE_SERVICE_TYPE)) throw new Error('Request type mismatch');
    return {
      items: (data ?? []).map((row): InboxItem => ({
        id: row.id, source, rawStatus: row.status,
        status: inboxStatusForStoredValue(source, row.status),
        createdAt: row.created_at, title: row.service_name,
        subtitle: row.order_number, contact: null, href: inboxRequestHref(source, row.id),
      })),
      total: count,
    };
  }
  const absent = Promise.resolve({ data: [], count: 0, error: null });
  const [partners, listings, consults, nbLeads, propertyInq] = await Promise.all([
    source === 'partner_applications' ? filter(expression => supabase.from('partner_applications').select('id, status, created_at, business_name, contact_name, contact_email, business_category', { count: 'exact' }).or(expression), () => supabase.from('partner_applications').select('id, status, created_at, business_name, contact_name, contact_email, business_category', { count: 'exact' })).order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + 49) : absent,
    source === 'listing_applications' ? filter(expression => supabase.from('listing_applications').select('id, status, created_at, applicant_name, applicant_email, listing_type, service_category, product_category, property_type, city', { count: 'exact' }).or(expression), () => supabase.from('listing_applications').select('id, status, created_at, applicant_name, applicant_email, listing_type, service_category, product_category, property_type, city', { count: 'exact' })).order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + 49) : absent,
    source === 'consultation_requests' ? filter(expression => supabase.from('consultation_requests').select('id, status, created_at, name, email, request_type, vertical_id', { count: 'exact' }).or(expression), () => supabase.from('consultation_requests').select('id, status, created_at, name, email, request_type, vertical_id', { count: 'exact' })).order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + 49) : absent,
    source === 'nb_leads' ? filter(expression => supabase.from('nb_leads').select('id, status, created_at, full_name, email, phone, project_id', { count: 'exact' }).or(expression), () => supabase.from('nb_leads').select('id, status, created_at, full_name, email, phone, project_id', { count: 'exact' })).order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + 49) : absent,
    source === 'property_inquiries' ? filter(expression => supabase.from('property_inquiries').select('id, status, created_at, name, email, phone, property_id, message', { count: 'exact' }).or(expression), () => supabase.from('property_inquiries').select('id, status, created_at, name, email, phone, property_id, message', { count: 'exact' })).order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + 49) : absent,
  ]);

  const selected = { partner_applications: partners, listing_applications: listings, consultation_requests: consults, nb_leads: nbLeads, property_inquiries: propertyInq }[source];
  if (selected.error) throw selected.error;
  if (selected.count === null) throw new Error('Application count unavailable');
  const items: InboxItem[] = [];

  for (const r of partners.data ?? []) {
    items.push({
      id: r.id, source: 'partner_applications',
      rawStatus: r.status || 'new', status: inboxStatusForStoredValue('partner_applications', r.status),
      createdAt: r.created_at!, title: r.business_name || r.contact_name || 'Partner',
      subtitle: r.business_category || null,
      contact: r.contact_email || null,
      href: inboxRequestHref('partner_applications', r.id),
      vertical: r.business_category,
    });
  }
  for (const r of listings.data ?? []) {
    items.push({
      id: r.id, source: 'listing_applications',
      rawStatus: r.status || 'new', status: inboxStatusForStoredValue('listing_applications', r.status),
      createdAt: r.created_at!, title: r.applicant_name || `Listing ${r.listing_type}`,
      subtitle: r.service_category || r.product_category || r.property_type || r.listing_type,
      contact: r.applicant_email || null,
      href: inboxRequestHref('listing_applications', r.id),
      vertical: r.listing_type,
    });
  }
  for (const r of consults.data ?? []) {
    items.push({
      id: r.id, source: 'consultation_requests',
      rawStatus: r.status || 'new', status: inboxStatusForStoredValue('consultation_requests', r.status),
      createdAt: r.created_at!, title: r.name || 'Consultation',
      subtitle: r.request_type || r.vertical_id,
      contact: r.email || null,
      href: inboxRequestHref('consultation_requests', r.id),
      vertical: r.vertical_id,
    });
  }
  for (const r of nbLeads.data ?? []) {
    items.push({
      id: r.id, source: 'nb_leads',
      rawStatus: r.status || 'new', status: inboxStatusForStoredValue('nb_leads', r.status),
      createdAt: r.created_at!, title: r.full_name || 'Newbuild lead',
      subtitle: r.project_id ? `Project ${r.project_id.slice(0, 8)}` : null,
      contact: r.email || r.phone || null,
      href: inboxRequestHref('nb_leads', r.id),
    });
  }
  for (const r of propertyInq.data ?? []) {
    items.push({
      id: r.id, source: 'property_inquiries',
      rawStatus: r.status || 'new', status: inboxStatusForStoredValue('property_inquiries', r.status),
      createdAt: r.created_at!, title: r.name || 'Property inquiry',
      subtitle: r.message ? r.message.slice(0, 80) : null,
      contact: r.email || r.phone || null,
      href: inboxRequestHref('property_inquiries', r.id),
    });
  }

  return { items: items.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1)), total: selected.count };
}


export function nextHelpInboxStatus(status: unknown): 'in_progress' | 'closed' | null {
  if (status === 'new') return 'in_progress';
  if (status === 'triaged' || status === 'in_progress' || status === 'waiting_user') return 'closed';
  return null;
}

export async function updateHelpInboxStatus(id: string, expectedStatus: string) {
  const status = nextHelpInboxStatus(expectedStatus);
  if (!status || !isInboxRequestId(id)) throw new Error('Invalid Help request transition');
  // Compare-and-set against the same canonical row; the database still checks RLS.
  // No internal notes, reassignment or outbound action are part of this transition.
  const { data, error } = await typedFrom('help_requests')
    .update({ status })
    .eq('id', id)
    .eq('status', expectedStatus)
    .select('id,status')
    .maybeSingle();
  if (error) throw error;
  if (!data) return false;
  if (data.id !== id || data.status !== status) throw new Error('Help request update could not be confirmed');
  return true;
}


// Acknowledge the operator queue, not the underlying property access workflow.
export async function acknowledgeExtendedInbox(source: InboxSource, id: string, expectedStatus: string, mirrorSource?: string) {
  if (!isInboxRequestId(id)) throw new Error('Invalid request selection');
  if (source === 'property_management_requests' && expectedStatus === 'pending') {
    const { data, error } = await untypedRpc('acknowledge_management_inbox', { p_id: id });
    if (error) throw error;
    return data === true;
  }
  if (!(source === 'lead_magnet_submissions' && expectedStatus === 'new') &&
      !(source === 'nb_leads' && expectedStatus === 'new' && mirrorSource?.startsWith('magnet:'))) throw new Error('Invalid request transition');
  let query = typedFrom(source).update({ status: 'contacted' }).eq('id', id).eq('status', expectedStatus);
  query = source === 'lead_magnet_submissions' ? query.is('nb_lead_id', null) : query.eq('source', mirrorSource);
  const { data, error } = await query.select('id,status').maybeSingle();
  if (error) throw error;
  if (!data) return false;
  if (data.id !== id || data.status !== 'contacted') throw new Error('Request update could not be confirmed');
  return true;
}
