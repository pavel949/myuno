import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Banknote } from 'lucide-react';
import { ApplianceGuideCard } from '@/components/guest/ApplianceGuideCard';
import { LandingProblemSolution } from './LandingProblemSolution';
import { PaymentMethodChoices } from '@/components/owner/PaymentMethodChoices';
import { PublicAssetTypeChoices } from '@/components/property/commercial/PublicAssetTypeChoices';
afterEach(cleanup);
it.each([false, true])('retains authored appliance content and safe video-link attributes, ru=%s', isRu => {
  render(<ApplianceGuideCard isRu={isRu} guide={{ id: 'synthetic', name: 'Washer', name_ru: 'Стиральная машина', instructions: 'Press start', instructions_ru: 'Нажмите старт', video_url: 'https://example.invalid/synthetic-video' }} />);
  expect(screen.getByText(isRu ? 'Стиральная машина' : 'Washer')).toBeInTheDocument();
  expect(screen.getByText(isRu ? 'Нажмите старт' : 'Press start')).toBeInTheDocument();
  const link = screen.getByRole('link', { name: isRu ? 'Смотреть видео' : 'Watch video' });
  expect(link).toHaveAttribute('target', '_blank'); expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});
it('keeps missing translation fallback and omits an absent video link', () => {
  render(<ApplianceGuideCard isRu guide={{ id: 'synthetic', name: 'Washer', instructions: 'Press start', name_ru: '', instructions_ru: '' }} />);
  expect(screen.getByText('Washer')).toBeInTheDocument(); expect(screen.getByText('Press start')).toBeInTheDocument(); expect(screen.queryByRole('link')).toBeNull();
});
it('retains problem and solution text without adding an interactive action', () => {
  render(<LandingProblemSolution problem="Synthetic problem" solution="Synthetic solution" />);
  expect(screen.getByText('Synthetic problem')).toBeInTheDocument(); expect(screen.getByText('Synthetic solution')).toBeInTheDocument(); expect(screen.queryByRole('button')).toBeNull();
});
it.each([false, true])('payment-method and type choices only update local form selection, ru=%s', isRu => {
  const submit = vi.fn(event => event.preventDefault()); const method = vi.fn(); const type = vi.fn();
  render(<form onSubmit={submit}>
    <PaymentMethodChoices isRu={isRu} items={[{ value: 'cash', labelEn: 'Cash', labelRu: 'Наличные', icon: Banknote }]} value="cash" onChange={method} />
    <PublicAssetTypeChoices isRu={isRu} items={[{ id: 'office', labelEn: 'Office', labelRu: 'Офис', icon: '🏢' }]} value="office" onChange={type} />
  </form>);
  fireEvent.click(screen.getByRole('button', { name: isRu ? 'Наличные' : 'Cash' })); expect(method).toHaveBeenCalledWith('cash');
  const choice = screen.getByRole('button', { name: isRu ? /Офис/ : /Office/ }); expect(choice).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(choice); expect(type).toHaveBeenCalledWith('office'); expect(submit).not.toHaveBeenCalled();
});
