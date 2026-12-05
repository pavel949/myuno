import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { VendorCombobox } from './VendorCombobox';
const state = vi.hoisted(() => ({ language: 'en' }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: state.language }) }));
vi.mock('@/hooks/useExpenseAutocomplete', () => ({ useExpenseAutocomplete: () => ({
  recentVendors: [{ name: 'Synthetic Vendor', count: 4 }, { name: 'Other Vendor', count: 2 }],
  suggestVendor: (input: string) => input ? [{ name: 'Synthetic Vendor', count: 4 }] : [],
  suggestCategory: (name: string) => name === 'Synthetic Vendor' ? 'synthetic-category' : null,
}) }));
const scrollDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
beforeAll(() => Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() }));
afterAll(() => { if (scrollDescriptor) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', scrollDescriptor); else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView'); });
afterEach(cleanup);
it.each(['en', 'ru'])('retains typed selection and category suggestion through the actual picker (%s)', language => {
  state.language = language;
  const change = vi.fn(); const category = vi.fn();
  render(<VendorCombobox value="" onChange={change} onCategorySuggestion={category} />);
  const input = screen.getByPlaceholderText(language === 'ru' ? 'Поставщик / магазин' : 'Vendor / store');
  fireEvent.focus(input); fireEvent.change(input, { target: { value: 'Syn' } });
  expect(change).toHaveBeenLastCalledWith('Syn');
  expect(screen.getByText(language === 'ru' ? '4 раз' : '4 times')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('option', { name: /Synthetic Vendor/ }));
  expect(change).toHaveBeenLastCalledWith('Synthetic Vendor');
  expect(category).toHaveBeenLastCalledWith('synthetic-category');
  expect(input).toHaveValue('Synthetic Vendor');
});
it('keeps frequent-vendor selection and omits unknown category suggestions', () => {
  state.language = 'en'; const change = vi.fn(); const category = vi.fn();
  render(<VendorCombobox value="" onChange={change} onCategorySuggestion={category} />);
  fireEvent.focus(screen.getByPlaceholderText('Vendor / store'));
  expect(screen.getByText('Frequent')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('option', { name: /Other Vendor/ }));
  expect(change).toHaveBeenLastCalledWith('Other Vendor'); expect(category).not.toHaveBeenCalled();
});
