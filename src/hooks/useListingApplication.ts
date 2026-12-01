import { useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang } from '@/lib/i18n/pickLang';
import { toast } from 'sonner';
import { listingOfferHref } from '@/lib/config/routes';
import { buildListingApplicationPayload } from '@/lib/listing/listingApplicationPayload';
import {
  EMPTY_DRAFT, OFFER_LISTING_TYPE, isCategoryComplete, parseOffer, withOffer,
  type ListingApplicationDraft, type ListingOffer, type ListingType,
} from '@/lib/listing/listingOffers';

export type { ListingApplicationDraft, ListingOffer, ListingType };
export type ApplicationStatus = 'draft' | 'pending' | 'under_review' | 'approved' | 'rejected' | 'revision_requested';

/** Type, category, basics, details, photos, price, contact, review. */
export const LISTING_STEP_COUNT = 8;
const REVIEW_STEP = LISTING_STEP_COUNT - 1;
const DRAFT_STORAGE_KEY = 'listing_application_draft';

function readStoredDraft(): ListingApplicationDraft {
  try {
    const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : null;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const draft = parsed as ListingApplicationDraft;
      const offer = parseOffer(draft.offer);
      // A draft saved before the four offers has no offer: the person chooses again and keeps the texts.
      return { ...EMPTY_DRAFT, ...draft, offer: offer ?? undefined, listing_type: offer ? OFFER_LISTING_TYPE[offer] : 'property' };
    }
  } catch {
    // An unreadable draft starts a new one.
  }
  return { ...EMPTY_DRAFT };
}

const storeDraft = (draft: ListingApplicationDraft) => {
  try { localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft)); } catch { /* storage may be unavailable */ }
};

export function useListingApplication() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedOffer = parseOffer(searchParams.get('offer'));
  const resume = searchParams.get('continue') === 'true';

  const [draft, setDraft] = useState<ListingApplicationDraft>(() => {
    const stored = readStoredDraft();
    return requestedOffer && !resume ? withOffer(stored, requestedOffer) : stored;
  });
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // Returning from sign-in reopens the review step when the draft is ready for it.
  const [currentStep, setCurrentStep] = useState(() => (resume && isCategoryComplete(draft) ? REVIEW_STEP : 0));
  const [maxReachedStep, setMaxReachedStep] = useState(currentStep);

  const setOffer = useCallback((offer: ListingOffer) => {
    setDraft(prev => {
      const updated = withOffer(prev, offer);
      storeDraft(updated);
      return updated;
    });
  }, []);

  const updateDraft = useCallback((updates: Partial<ListingApplicationDraft>) => {
    setDraft(prev => {
      const updated = { ...prev, ...updates };
      storeDraft(updated);
      return updated;
    });
  }, []);

  const write = useCallback(async (status: 'draft' | 'pending') => {
    if (!user) throw new Error('Sign-in required');
    const payload = buildListingApplicationPayload(draft, { userId: user.id, email: user.email, name: user.user_metadata?.name, status });
    if (applicationId) {
      const { error } = await supabase.from('listing_applications').update(payload).eq('id', applicationId);
      if (error) throw error;
      return;
    }
    // Rows are created as drafts (the insert rule admits nothing else), then submitted by an update.
    const { data, error } = await supabase.from('listing_applications').insert([{ ...payload, status: 'draft' as const, submitted_at: null }]).select('id').single();
    if (error) throw error;
    setApplicationId(data.id);
    if (status === 'pending') {
      const { error: submitError } = await supabase.from('listing_applications').update(payload).eq('id', data.id);
      if (submitError) throw submitError;
    }
  }, [user, draft, applicationId]);

  const saveDraft = useCallback(async () => {
    storeDraft(draft);
    if (!user || !draft.offer) return;
    setIsSaving(true);
    try {
      await write('draft');
    } catch {
      toast.error(pickLang(language, { ru: 'Не удалось сохранить черновик. Сведения остались на этом устройстве.', en: 'The draft could not be saved. Your answers are kept on this device.', th: 'บันทึกแบบร่างไม่สำเร็จ ข้อมูลยังอยู่ในอุปกรณ์นี้' }));
    } finally {
      setIsSaving(false);
    }
  }, [user, draft, write, language]);

  const submitApplication = useCallback(async (): Promise<boolean> => {
    if (!draft.offer) return false;
    if (!user) {
      storeDraft(draft);
      navigate(`/auth?redirect=${encodeURIComponent(`${listingOfferHref()}?continue=true`)}`);
      return false;
    }
    setIsLoading(true);
    try {
      await write('pending');
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setDraft({ ...EMPTY_DRAFT });
      return true;
    } catch {
      toast.error(pickLang(language, { ru: 'Не удалось отправить заявку. Повторите попытку.', en: 'The application could not be sent. Please try again.', th: 'ส่งคำขอไม่สำเร็จ กรุณาลองอีกครั้ง' }));
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user, draft, write, navigate, language]);

  const nextStep = useCallback(() => {
    setCurrentStep(prev => {
      const next = Math.min(REVIEW_STEP, prev + 1);
      setMaxReachedStep(max => Math.max(max, next));
      return next;
    });
  }, []);
  const prevStep = useCallback(() => setCurrentStep(prev => Math.max(0, prev - 1)), []);
  const goToStep = useCallback((step: number) => { if (step <= maxReachedStep) setCurrentStep(step); }, [maxReachedStep]);

  return { draft, applicationId, isLoading, isSaving, currentStep, setOffer, updateDraft, saveDraft, submitApplication, nextStep, prevStep, goToStep };
}
