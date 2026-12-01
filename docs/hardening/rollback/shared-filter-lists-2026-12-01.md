# Rollback — shared filter lists and district clean-up (2026-12-01)

Data-only changes on the live database, made with owner approval. No schema, RLS, grant, booking, pricing or payment change.

## 1. Shared list entries added (`lookup_values`)

| lookup_type | value_key |
|---|---|
| district | old-town, kalim, wichit, ratsada |
| cuisine | steak-grill |
| event_category | beach_club, dj_party, cultural, sports_fitness, music_live, nightlife, dining |
| marina | royal-phuket-marina, phuket-boat-lagoon, ao-po-grand-marina, phuket-yacht-haven, chalong-pier, ao-yon |

Rollback (switch off rather than delete, so stored links keep resolving):

```sql
UPDATE public.lookup_values SET is_active = false
WHERE (lookup_type = 'district' AND value_key IN ('old-town','kalim','wichit','ratsada'))
   OR (lookup_type = 'cuisine' AND value_key = 'steak-grill')
   OR (lookup_type = 'event_category' AND value_key IN ('beach_club','dj_party','cultural','sports_fitness','music_live','nightlife','dining'))
   OR lookup_type = 'marina';
```

Switching off the event categories hides the category chips on the events page (all events stay listed under "All").

## 2. Shared list entries changed

- `district / cape-panwa`: `metadata.aliases = ["Panwa"]` (was `{}`).
- `event_category / sports_fitness`: `sort_order = 4`, `metadata.aliases = ["sports"]`; `event_category / sports`: `sort_order` 4 → 17.
- `value_th` set (was NULL): districts `laguna`, `kamala`, `surin`, `bang-tao`; yacht types `catamaran`, `speedboat`, `motor-yacht`, `motor_yacht`, `superyacht`.

```sql
UPDATE public.lookup_values SET metadata = '{}'::jsonb WHERE lookup_type = 'district' AND value_key = 'cape-panwa';
UPDATE public.lookup_values SET sort_order = 4 WHERE lookup_type = 'event_category' AND value_key = 'sports';
UPDATE public.lookup_values SET value_th = NULL
WHERE (lookup_type = 'district' AND value_key IN ('laguna','kamala','surin','bang-tao'))
   OR (lookup_type = 'yacht_type' AND value_key IN ('catamaran','speedboat','motor-yacht','motor_yacht','superyacht'));
```

## 3. Restaurant spellings (`listings`, vertical `restaurant`)

| id | district before | district after |
|---|---|---|
| 34b5046f-13f5-4259-9f05-5ffef265e1cc | Panwa | Cape Panwa |
| 2e4f9dfe-0545-447f-9f49-a82bdcaf9049 | Cherng Talay | Cherngtalay |

```sql
UPDATE public.listings SET district = 'Panwa' WHERE id = '34b5046f-13f5-4259-9f05-5ffef265e1cc';
UPDATE public.listings SET district = 'Cherng Talay' WHERE id = '2e4f9dfe-0545-447f-9f49-a82bdcaf9049';
```

## 4. District filled for tours and experiences (`listings`, vertical `experience`)

73 records had `district IS NULL` and a stored address naming a place; the district was set from that address
(for example "Chalong Pier" → Chalong, "Royal Phuket Marina" → Koh Kaew, "Rassada Pier" → Ratsada, "Ao Yon" → Cape Panwa).
Addresses naming two departure points ("… Pier or … Marina"), hotel pickup, or places outside Phuket were left empty.

Rollback — every affected record had no district before:

```sql
UPDATE public.listings SET district = NULL WHERE vertical = 'experience' AND id IN (
'eae0d4fa-cfbf-4d9b-86e4-00a11c0e7c61','4e13523c-a129-42d0-a2ff-c36646e0d653','ccf3dc50-b46b-4681-8f9d-4ba387fa3273','fa
000001-0001-0001-0001-000000000001','fa000001-0001-0001-0001-000000000008','4e40c1ea-e059-4e80-a26c-01630d97d290','063fe
9dd-df32-4a49-812a-ee479cf738ec','fa000001-0001-0001-0001-000000000014','e1000001-0001-0001-0001-000000000006','e1000001
-0001-0001-0001-000000000010','fa000001-0001-0001-0001-000000000009','fa000001-0001-0001-0001-000000000015','fa000001-00
01-0001-0001-000000000013','5b065150-6bc5-4fa2-b8c5-01e88a95397d','aec87c9e-4979-4eda-813f-da24286669ce','0950c975-fd87-
4095-b80d-d091f9442f31','fa000001-0001-0001-0001-000000000003','7812b5b6-c697-45fb-aa2a-3ba4c1c07db0','05539219-b273-446
3-89d6-ffca89b37551','658371b5-37cf-45f4-a8aa-d1bab28069a0','ed1a8a10-fe68-4871-a30e-f1bcf8bf147d','fa000001-0001-0001-0
001-000000000012','85c441ef-41b8-4c52-bf43-933b499b85fc','6c89543b-102a-4eb0-b8bb-d8c87cc51cfd','fa000001-0001-0001-0001
-000000000002','c6dfb708-3741-451d-9101-505165324351','22b6b072-c3e4-4b72-9e8d-0f893a9c3074','9c091fec-41c1-4586-9bed-2c
1678adcac3','055a367d-1a27-48a6-8d81-fdbc36c94522','fa000001-0001-0001-0001-000000000010','309ed7de-0d5f-47d3-ad01-f11aa
b45e02f','039c2774-25e4-44ae-8446-31c2ba5822cf','7e7718f1-a0a3-48a0-9e8b-4ccf5c6978b6','16ba4a6d-1f5d-4981-9419-60f488e8
2287','c0be5bc0-60f4-4d7f-9cb9-a5ec5048d9be','3da22d0d-0a3a-44da-94a5-e7ab4ad4142a','32dbcd8e-d6d0-4bef-abff-4f649b1aaf2
0','b5bc2d00-d5e9-4204-9d6a-c46b88bad44d','c722b4b9-adb7-4cc4-b940-7128a72e9a82','0aa73fce-9a29-4133-840b-514e0a180976',
'9a5e13f8-53e0-4475-a9b0-07a2d1b2480f','2806d32b-a7ed-4dcd-aeae-f7bfbb382c31','fa000001-0001-0001-0001-000000000011','1b
39f45d-c591-43f7-b2a2-d88d637a0ec0','e2a1accf-48fc-4eef-90a5-a9f50a11ebbe','18a8945b-dcd9-4528-9c37-757b90b21fe8','8f20f
c11-a1c6-4a28-a976-93c27106c058','36f67745-550c-4da3-a0e8-dde47a19966e','059d2c32-67da-460b-bea5-964a5c659611','dba0e596
-99ff-4c67-b159-61d24105635b','ecc0a8ae-d232-4af9-a2af-ed09af8e978b','305303e7-366c-4cac-8dcb-a82466383627','7a4441a2-66
c0-41ad-ab3e-6333ae3b0102','fdbdce72-164a-4e86-8888-4a927b739519','289c766d-33d3-479e-ab41-2832bc48bf7f','043ac975-6e04-
4f40-9257-fc80807c8e60','fa000001-0001-0001-0001-000000000006','5c58a08c-526e-475a-956c-2cd6cc0688e0','7b6c7ff9-543c-402
8-bf12-48f568fc9011','aef4fb73-3df8-4e27-a260-50fc1dc3f265','cb34f286-caa1-4593-99fc-1e2aa1274bd2','8f0254f6-ab8c-424d-9
d2d-8b5790daa08b','961a6cf0-0f3f-41ec-b3a0-a601e136c957','4010f503-b054-4dc4-83ff-5b97ad96786d','7823512b-95cc-4b77-8a1f
-9a8a363ce8ed','678367b6-2bc3-4272-9f06-7121a40803af','e1000001-0001-0001-0001-000000000004','e1000001-0001-0001-0001-00
0000000005','e1000001-0001-0001-0001-000000000011','fd69b550-a8ba-4e73-8bfb-e6dbd2ca91be','ff755ab9-c9e7-4386-af0a-cf6c7
35a7406','7e14f0f4-982c-4709-bebd-431a5aae01d9','846d7aeb-07f1-4b38-b2e0-bffc4263b1a4'
);
```

## 5. District filled for boats (`listings`, vertical `yacht`)

Every boat had `district IS NULL`. The district was set from the stored departure address:
Royal Phuket Marina and Boat Lagoon → Koh Kaew, Ao Po Grand Marina → Ao Po, Chalong → Chalong.
Marina aliases added: `ao-po-grand-marina` + "Aopo Grand Marina", `chalong-pier` + "Chalong Marina".

```sql
UPDATE public.listings SET district = NULL WHERE vertical = 'yacht';
```

## Left for the team to decide (not changed)

- Restaurants whose district and area contradict each other: `e8909a74-ee4c-4c4a-a180-5e236ba17e67` (district Kata, area Cherngtalay), `b3dc6dbd-4a08-4441-8087-e19464034043` (district Nai Harn, area Chalong).
- Restaurants in other cities (Bangkok areas, Pattaya, Samui) stay outside the Phuket district list.
- Boats with a vague or out-of-Phuket address ("Phuket", "Phuket Marina", "Ocean Marina Yacht Club", "Andaman Sea", "Asia") keep an empty district and match no departure point.
