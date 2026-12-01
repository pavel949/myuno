import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import PropertySellLanding from '@/pages/property/PropertySellLanding';
import { LandingLeadForm } from './LandingLeadForm';
const fixture = vi.hoisted(() => ({ submit: vi.fn(), language: 'en' }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: fixture.language }) }));
vi.mock('@/hooks/useCapitalIntroRequest', () => ({ useCapitalIntroRequest: () => ({ isPending: false, mutateAsync: vi.fn() }) }));
vi.mock('@/hooks/useUniversalLead', () => ({ useUniversalLead: () => ({ submitLead: { isPending: false, mutateAsync: fixture.submit } }) }));
beforeEach(() => { fixture.submit.mockReset(); fixture.language = 'en'; });
afterEach(cleanup);
function show() { render(<LandingLeadForm variant="universal" verticalId="properties" entryPoint="synthetic-owner" />); fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Synthetic owner' } }); fireEvent.change(screen.getByLabelText(/Phone/), { target: { value: '+66000000000' } }); }
it.each([null, { id: '' }, { id: '  ' }])('keeps the form and shows unconfirmed error for missing receipt %s, blocks unverified retry', async receipt => {
 fixture.submit.mockResolvedValueOnce(receipt).mockResolvedValueOnce({ id: 'synthetic-request' }); show();
 fireEvent.click(screen.getByRole('button', { name: 'Submit request' })); expect(await screen.findByRole('alert')).toHaveTextContent('Do not send a new request'); expect(screen.queryByText('Request saved')).toBeNull();
 expect(screen.getByRole('button', { name: 'Submit request' })).toBeDisabled();
 fireEvent.submit(screen.getByRole('button', { name: 'Submit request' }).closest('form')!); expect(fixture.submit).toHaveBeenCalledOnce();
 expect(screen.getByRole('link', { name: 'Contact the team (opens a new tab)' })).toHaveAttribute('href', '/contact');
});
it('preserves inputs after server error and synchronously prevents concurrent submit events', async () => {
 let reject!: (error: Error) => void; fixture.submit.mockImplementationOnce(() => new Promise((_resolve, no) => { reject = no; })); show();
 const form = screen.getByRole('button', { name: 'Submit request' }).closest('form')!;
 fireEvent.submit(form); fireEvent.submit(form); expect(fixture.submit).toHaveBeenCalledOnce(); expect(screen.getByRole('button', { name: 'Sending…' })).toBeDisabled();
 reject(new Error('Synthetic rejection')); expect(await screen.findByRole('alert')).toBeVisible(); expect(screen.getByLabelText(/Name/)).toHaveValue('Synthetic owner'); await waitFor(() => expect(screen.getByRole('button', { name: 'Submit request' })).toBeDisabled());
});
it('renders Thai shared labels and optional Thai caller copy', () => {
 fixture.language = 'th'; render(<LandingLeadForm variant="universal" entryPoint="synthetic-owner" submitLabel={{ ru: 'Отправить', en: 'Send', th: 'ส่งถึงทีม' }} />);
 expect(screen.getByLabelText(/ชื่อ/)).toBeVisible(); expect(screen.getByLabelText(/โทรศัพท์/)).toBeVisible(); expect(screen.getByLabelText('อีเมล')).toBeVisible(); expect(screen.getByRole('button', { name: 'ส่งถึงทีม' })).toBeDisabled();
});
it('keeps Russian consent accurate for an owner-specific submit label', () => {
 fixture.language = 'ru';
 render(<LandingLeadForm variant="universal" entryPoint="synthetic-owner" submitLabel={{ ru: 'Обсудить управление', en: 'Ask about management', th: 'สอบถามการจัดการ' }} />);
 expect(screen.getByRole('button', { name: 'Обсудить управление' })).toBeVisible();
 expect(screen.getByText('Отправляя заявку, вы соглашаетесь с обработкой персональных данных.')).toBeVisible();
 expect(screen.queryByText(/Нажимая «Отправить»/)).toBeNull();
});

it('preserves canonical project context and purchase intent in an isolated inquiry', async () => {
 fixture.submit.mockResolvedValue({ id: 'synthetic-receipt' });
 render(<LandingLeadForm variant="universal" verticalId="properties" universalRequestType="property_purchase" entryPoint="offplan_project_synthetic" contextMetadata={{ project_id: 'synthetic-project' }} />);
 fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Synthetic buyer' } });
 fireEvent.change(screen.getByLabelText(/Phone/), { target: { value: '+66000000000' } });
 fireEvent.click(screen.getByRole('button', { name: 'Submit request' }));
 expect(await screen.findByText('Request saved')).toBeVisible();
 expect(fixture.submit).toHaveBeenCalledWith(expect.objectContaining({ vertical_id: 'properties', request_type: 'property_purchase', vertical_metadata: { project_id: 'synthetic-project' } }));
});

it('keeps existing entity context when the owner journey adds its intent', async () => {
 fixture.submit.mockResolvedValue({id:'synthetic-owner-receipt'});
 render(<LandingLeadForm variant="universal" entryPoint="synthetic-owner" contextMetadata={{property_id:'synthetic-property'}} requestContext={{intent:'management',label:{ru:'Управление',en:'Management',th:'จัดการ'}}} />);
 fireEvent.change(screen.getByLabelText(/Name/),{target:{value:'Synthetic owner'}});
 fireEvent.change(screen.getByLabelText(/Phone/),{target:{value:'+66000000000'}});
 fireEvent.click(screen.getByRole('button',{name:'Submit request'}));
 expect(await screen.findByText('Request saved')).toBeVisible();
 expect(fixture.submit).toHaveBeenCalledWith(expect.objectContaining({vertical_metadata:{property_id:'synthetic-property',owner_intent:'management'}}));
});

it('routes the public sale form to the existing property consultation workflow', async () => {
 fixture.submit.mockResolvedValue({ id: 'synthetic-sale-receipt' });
 render(<PropertySellLanding />);
 expect(screen.getByRole('heading', { name: 'Sell property in Phuket' })).toBeVisible();
 fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Synthetic seller' } });
 fireEvent.change(screen.getByLabelText(/Phone/), { target: { value: '+66000000000' } });
 fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Synthetic apartment in Bang Tao' } });
 fireEvent.click(screen.getByRole('button', { name: 'Send enquiry' }));
 expect(await screen.findByText('Request saved')).toBeVisible();
 expect(fixture.submit).toHaveBeenCalledWith(expect.objectContaining({
   vertical_id: 'properties',
   request_type: 'property_consultation',
   entry_point: '/property/sell',
   vertical_metadata: { owner_intent: 'sell_property' },
   notes: 'Property sale\nSynthetic apartment in Bang Tao',
 }));
});

it('shows only the confirmed consultation reference and keeps team delivery pending', async () => {
 fixture.submit.mockResolvedValue({id:'synthetic-confirmed-receipt'});show();fireEvent.click(screen.getByRole('button',{name:'Submit request'}));
 expect(await screen.findByText('synthetic-confirmed-receipt')).toBeVisible();expect(screen.getByText(/A team reply is pending/)).toBeVisible();
});

it('allows correction after a proven validation rejection', async () => {
 fixture.submit.mockRejectedValueOnce({ code: 'P0001', message: 'phone_required' }).mockResolvedValueOnce({ id: 'synthetic-corrected-request' }); show();
 fireEvent.click(screen.getByRole('button', { name: 'Submit request' }));
 expect(await screen.findByRole('alert')).toHaveTextContent('Check your name and phone');
 const button = screen.getByRole('button', { name: 'Submit request' }); await waitFor(() => expect(button).toBeEnabled());
 fireEvent.change(screen.getByLabelText(/Phone/), { target: { value: '+66812345678' } }); fireEvent.click(button);
 expect(await screen.findByText('synthetic-corrected-request')).toBeVisible(); expect(fixture.submit).toHaveBeenCalledTimes(2);
});
