import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Plane, House } from 'lucide-react';
import { afterEach, expect, it, vi } from 'vitest';
import { LandingServiceChoices } from './LandingSections';

afterEach(cleanup);
it.each([true, false])('preserves labels, order and the exact chosen destination, ru=%s', isRu => {
  const navigate = vi.fn();
  render(<LandingServiceChoices isRu={isRu} onNavigate={navigate} items={[
    { icon: Plane, labelEn: 'Arrival', labelRu: 'Прибытие', descEn: 'Travel support', descRu: 'Помощь в поездке', path: '/transport?from=airport#request', color: 'primary' },
    { icon: House, labelEn: 'Home', labelRu: 'Жильё', descEn: 'Published homes', descRu: 'Опубликованные объекты', path: '/property/search?tenancy=short', color: 'primary' },
  ]} />);
  const buttons = screen.getAllByRole('button');
  expect(buttons[0]).toHaveTextContent(isRu ? 'ПрибытиеПомощь в поездке' : 'ArrivalTravel support');
  expect(buttons[1]).toHaveTextContent(isRu ? 'ЖильёОпубликованные объекты' : 'HomePublished homes');
  expect(navigate).not.toHaveBeenCalled();
  fireEvent.click(buttons[0]);
  fireEvent.click(buttons[1]);
  expect(navigate.mock.calls).toEqual([['/transport?from=airport#request'], ['/property/search?tenancy=short']]);
});
