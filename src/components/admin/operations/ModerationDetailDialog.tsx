import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { fetchModerationDetail, type ModerationDetailType } from '@/lib/adminModeration';
import { pickLang } from '@/lib/i18n/pickLang';

function ReviewImage({ url, alt, unavailable }: { url: string; alt: string; unavailable: string }) {
  const [failed, setFailed] = useState(false);
  return <figure className="min-w-0 overflow-hidden rounded-lg border border-border bg-muted">
    {failed ? <p className="flex aspect-video items-center justify-center p-4 text-sm text-muted-foreground">{unavailable}</p>
      : <img src={url} alt={alt} loading="lazy" referrerPolicy="no-referrer" className="aspect-video w-full object-contain" onError={() => setFailed(true)} />}
  </figure>;
}

export function ModerationDetailDialog({selection,onClose,onReturnFocus}:{selection:{id:string;type:ModerationDetailType;actorId:string}|null;onClose:()=>void;onReturnFocus?:()=>void}) {
  const {user}=useAuth();
  const {language}=useLanguage();
  const active=!!selection && user?.id===selection.actorId;
  const query=useQuery({queryKey:['moderation-detail',user?.id,selection?.type,selection?.id],
    enabled:active, retry:false, staleTime:0,
    queryFn:()=>fetchModerationDetail(selection!.type,selection!.id)});
  const text=(en:string,ru:string,th:string)=>pickLang(language,{en,ru,th});
  const record=active && query.data?.id===selection?.id && query.data?.type===selection?.type ? query.data:null;
  const name = record && ((language==='ru'?record.name_ru||record.name_en:record.name_en||record.name_ru)||text('Name not provided','Название не указано','ไม่ได้ระบุชื่อ'));
  const approvalLabels: Record<string, string> = {
    pending: text('Pending review','На проверке','รอตรวจสอบ'),
    approved: text('Approved','Одобрено','อนุมัติแล้ว'),
    rejected: text('Rejected','Отклонено','ไม่อนุมัติ'),
    draft: text('Draft','Черновик','ฉบับร่าง'),
  };
  const images = record?.images.filter(url => { try { return ['https:', 'http:'].includes(new URL(url).protocol); } catch { return false; } }) ?? [];
  const updated = record?.updated_at ? new Date(record.updated_at) : null;
  return <Dialog open={active} onOpenChange={open=>{if(!open)onClose();}}>
    <DialogContent onCloseAutoFocus={event=>{event.preventDefault();onReturnFocus?.();}} className="left-auto right-0 top-0 h-dvh max-h-dvh w-full max-w-[var(--layout-width-form)] translate-x-0 translate-y-0 content-start overflow-y-auto rounded-none sm:rounded-none">
      <DialogHeader><DialogTitle>{text('Review persisted content','Проверка сохранённого контента','ตรวจสอบเนื้อหาที่บันทึก')}</DialogTitle>
        <DialogDescription>{text('Review the saved images and details. Close to refresh the queue before making a decision.','Проверьте сохранённые фотографии и данные. Закройте окно, чтобы обновить очередь перед решением.','ตรวจสอบรูปภาพและข้อมูลที่บันทึก ปิดเพื่อรีเฟรชคิวก่อนตัดสินใจ')}</DialogDescription></DialogHeader>
      {query.isFetching ? <p role="status">{text('Loading record…','Загрузка записи…','กำลังโหลดรายการ…')}</p> : query.isError || !record ? <div role="alert"><p>{text('Exact record could not be loaded. Access or content may have changed.','Не удалось загрузить точную запись. Доступ или контент могли измениться.','โหลดรายการที่ระบุไม่ได้ สิทธิ์หรือเนื้อหาอาจเปลี่ยนแปลง')}</p><Button onClick={()=>{void query.refetch();}}>{text('Retry','Повторить','ลองอีกครั้ง')}</Button></div> : <div className="space-y-4 min-w-0 break-words">
        <p className="text-xs">{record.type} · {record.id}</p>
        <h3 className="text-xl font-semibold">{name}</h3>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {images.map((url,index)=><ReviewImage key={`${index}-${url}`} url={url} alt={`${name} · ${index + 1}`} unavailable={text('Image could not be loaded','Не удалось загрузить изображение','ไม่สามารถโหลดรูปภาพได้')} />)}
        </div>
        {images.length === 0 && <p className="rounded-md border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">{text('No image references provided','Ссылки на изображения не указаны','ไม่ได้ระบุลิงก์รูปภาพ')}</p>}
        <p className="whitespace-pre-wrap">{(language==='ru'?record.description_ru||record.description_en:record.description_en||record.description_ru)||text('Description not provided','Описание не указано','ไม่ได้ระบุรายละเอียด')}</p>
        <dl className="grid gap-4 border-y border-border py-4 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-muted-foreground">{text('Stored price / currency','Сохранённая цена / валюта','ราคาที่บันทึก / สกุลเงิน')}</dt><dd className="mt-1 font-medium">{record.price ?? '—'} / {record.currency || '—'}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{text('Approval status','Статус проверки','สถานะการอนุมัติ')}</dt><dd className="mt-1 font-medium">{approvalLabels[record.approval_status || ''] || text('Unknown','Неизвестно','ไม่ทราบ')}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{text('Activity','Активность','สถานะการใช้งาน')}</dt><dd className="mt-1 font-medium">{record.is_active === true ? text('Active','Активно','เปิดใช้งาน') : record.is_active === false ? text('Inactive','Неактивно','ไม่ใช้งาน') : text('Unknown','Неизвестно','ไม่ทราบ')}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{text('Updated · Phuket time','Обновлено · время Пхукета','อัปเดต · เวลาภูเก็ต')}</dt><dd className="mt-1 font-medium">{updated && !Number.isNaN(updated.getTime()) ? new Intl.DateTimeFormat(language, {timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'short'}).format(updated) : text('Unknown','Неизвестно','ไม่ทราบ')}</dd></div>
        </dl>
        {!!record.images.length && <details className="text-xs text-muted-foreground"><summary className="min-h-11 cursor-pointer py-3">{text('Saved image references','Сохранённые ссылки на изображения','ลิงก์รูปภาพที่บันทึก')}</summary><ul className="space-y-2">{record.images.map((url,index)=><li key={`${index}-${url}`} className="break-all">{url}</li>)}</ul></details>}
      </div>}
    </DialogContent>
  </Dialog>;
}
