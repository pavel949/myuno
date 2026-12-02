import React from 'react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

interface SellSuccessStepProps {
  onStartAnother: () => void;
}

export function SellSuccessStep({ onStartAnother }: SellSuccessStepProps) {
  const { language } = useLanguage();
  const isRu = language === 'ru';
  
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', duration: 0.5 }}
        className="mb-6"
      >
        <div className="w-24 h-24 rounded-full bg-success/10 flex items-center justify-center">
          <CheckCircle2 className="h-12 w-12 text-success" />
        </div>
      </motion.div>
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-center max-w-sm"
      >
        <h1 className="text-2xl font-bold mb-2">
          {isRu ? 'Объявление отправлено!' : 'Listing Submitted!'}
        </h1>
        <p className="text-muted-foreground mb-8">
          {isRu 
            ? 'Ваше объявление отправлено на модерацию. Мы уведомим вас, когда оно будет опубликовано.' 
            : 'Your listing is now pending review. We\'ll notify you when it\'s published.'}
        </p>
        
        <div className="space-y-3">
          <Button 
            type="button"
            onClick={onStartAnother}
            className="w-full"
            size="lg"
          >
            <Plus className="h-4 w-4 mr-2" />
            {isRu ? 'Добавить ещё' : 'Add Another'}
          </Button>
          
          <Button 
            asChild
            variant="ghost"
            className="w-full"
          >
            <Link to="/classifieds">
              {isRu ? 'К объявлениям' : 'Browse classifieds'}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
