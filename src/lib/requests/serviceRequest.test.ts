import { describe, expect, it } from 'vitest';
import { buildServiceRequestPayload } from './serviceRequest';

describe('buildServiceRequestPayload', () => {
  it.each(['insurance', 'relocation', 'banking'] as const)('stores a %s request where the staff inbox reads it', topic => {
    const payload = buildServiceRequestPayload({
      topic, name: ' Anna ', phone: ' +66900000000 ', subject: 'Plan A',
      details: ['line one', '', null, ' line two '], entryPoint: '/x', language: 'ru',
    });
    expect(payload.vertical_id).toBe(topic);
    // The database accepts only its fixed request-type list.
    expect(payload.request_type).toBe('property_consultation');
    expect(payload.status).toBe('pending');
    expect(payload.name).toBe('Anna');
    expect(payload.phone).toBe('+66900000000');
    expect((payload.notes as string).split('\n').slice(1)).toEqual(['line one', 'line two']);
    expect(payload.notes as string).toContain('Plan A');
    expect(payload.vertical_metadata).toMatchObject({ intent: topic, subject: 'Plan A' });
  });

  it('never lets extra metadata replace the topic', () => {
    const payload = buildServiceRequestPayload({
      topic: 'banking', name: 'A', phone: '1', entryPoint: '/banking', language: 'en', metadata: { intent: 'other' },
    });
    expect(payload.vertical_metadata).toMatchObject({ intent: 'banking' });
  });
});
