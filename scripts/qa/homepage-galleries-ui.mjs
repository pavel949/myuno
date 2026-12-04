// Real anonymous Landing, public navigation, search and cards. Synthetic data only; no backend.
import { build } from 'esbuild';
import { mkdir, writeFile, readFile, rm, copyFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const root = process.cwd();
const cssOrigin = process.env.HOME_GALLERY_CSS_ORIGIN || 'http://localhost:8080';
const output =
  process.env.HOME_GALLERY_OUTPUT || '/tmp/browser/homepage-galleries-isolated';
await mkdir(output, { recursive: true });
await writeFile(path.join(output, 'fixture-home.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#dce5e3"/><path d="M80 340V190L320 70l240 120v150" fill="#a7bab5"/><text x="48" y="430" font-size="24" fill="#203333">SYNTHETIC HOME / QA ONLY</text></svg>');
// Static public assets referenced by absolute path from homepage components
// (e.g. homeServiceCategories yacht art). The QA browser only serves files in
// the output folder and aborts everything else, so mirror them here.
for (const asset of ['yachts/catamaran-53-1.webp', 'catalog/flowers/pink-garden-roses.webp']) {
  await mkdir(path.join(output, path.dirname(asset)), { recursive: true });
  await copyFile(path.join(root, 'public', asset), path.join(output, asset));
}
await rm(path.join(output, 'results.json'), { force: true });
const virtual = {
  '@/hooks/useFeatureFlag': `export const useFeatureFlag=()=>false;`,
  '@/hooks/useEvents': `import{rows,loading,error,retry}from'home-fixture';export const useEvents=({fromDate}={})=>({events:rows.map((p,i)=>({id:'event-'+i,is_active:true,event_date:fromDate,title_en:'Fixture event '+(i+1),title_ru:'Тестовое событие '+(i+1),images:['http://localhost:8080/fixture-home.svg']})),isLoading:loading,error:error?new Error('Fixture error'):null,refetch:retry});`,
  '@/hooks/usePlatformSocialLinks': `export const usePlatformSocialLinks=()=>({data:{}});`,
  'home-fixture': `
    const params=new URLSearchParams(location.search);export const lang=params.get('lang')||'en';export const state=params.get('state')||'data';
    export const loading=state==='loading',error=state==='error';export const retry=()=>window.fixtureRetries=(window.fixtureRetries||0)+1;
    export const projects=['bang_tao','rawai','kamala','nai_harn','layan','cherng_talay'].map((district,i)=>({id:'project-'+i,name_en:'Fixture community '+(i+1),name_ru:'Тестовый комплекс '+(i+1),district,images:[],cover_image:null}));
    export const rows=state==='data'?projects:[];
  `,
  '@/contexts/LanguageContext': `import{lang}from'home-fixture';export const useLanguage=()=>({language:lang,setLanguage:()=>{}});`,
  '@/contexts/AuthContext': `export const useAuth=()=>({user:null});`,
  '@/contexts/CurrencyContext': `
    export const currencies={THB:{code:'THB',symbol:'฿',name:'Thai baht',nameRu:'Тайский бат',rate:1}};
    export const useCurrency=()=>({currency:'THB',currencies,currencyInfo:currencies.THB,formatPrice:(n)=>'฿'+n.toLocaleString('en'),setCurrency:()=>{}});
  `,
  '@/contexts/ThemeContext': `export const useTheme=()=>({theme:'light',setTheme:t=>{window.fixtureTheme=t;document.documentElement.classList.toggle('dark',t==='dark')}});`,
  '@/components/layout/UserAvatarMenu': `export const UserAvatarMenu=()=>null;`,
  '@/components/market/MiniCart': `export const MiniCart=()=>null;`,
  '@/components/layout/AllAppsDrawer': `export const AllAppsDrawer=()=>null;`,
  '@/components/concierge/ConciergeHelpSheet': `export const ConciergeHelpSheet=()=>null;`,
  '@/components/seo/SEOHead': `export const SEOHead=()=>null;`,
  '@/hooks/usePWAInstall': `export const usePWAInstall=()=>({canInstall:false,isInstalled:false,isIOS:false,install:()=>{}});`,
  '@/hooks/usePrefetch': `export const usePrefetchRoute=()=>({prefetchRoute:()=>{}});`,
  '@/lib/prefetchRoute': `export const prefetchRoute=()=>{};`,
  '@/hooks/useUserCollections': `export const useUserCollections=()=>({isInCollection:()=>false,toggleCollection:()=>{}});`,
  '@/hooks/useOffplanProjects': `import{rows,loading,error,retry}from'home-fixture';export const useOffplanProjects=()=>({data:rows.map((p,i)=>({id:'development-'+i,nameEn:'Fixture development '+(i+1),nameRu:'Тестовая новостройка '+(i+1),district:p.district,coverImage:'http://localhost:8080/fixture-home.svg'})),isLoading:loading,isError:error,refetch:retry});`,
  '@/hooks/usePropertyProjects': `import{rows,loading,error,retry}from'home-fixture';export const usePublicPropertyProjects=()=>({data:rows,isLoading:loading,isError:error,refetch:retry});`,
  '@/hooks/useProperties': `
    import { rows, loading, error, retry } from 'home-fixture';
    export function useProperties(filters = {}) {
      const sale = filters.listingType === 'sale';
      return {
        data: rows.map((project, index) => ({
          id: (sale ? 'sale-' : 'home-') + index,
          title_en: (sale ? 'Fixture home for sale ' : 'Fixture home ') + (index + 1),
          title_ru: (sale ? 'Тестовое жильё на продажу ' : 'Тестовое жильё ') + (index + 1),
          district: project.district,
          property_type: 'villa',
          listing_type: sale ? 'sale' : 'rent',
          project_id: project.id,
          cover_image: 'http://localhost:8080/fixture-home.svg',
          images: [],
          bedrooms: 2,
          area_sqm: 120,
          price: sale ? 6000000 + index * 100000 : 2000,
          price_period: sale ? null : 'night',
          currency: 'THB',
          created_at: '2026-10-01',
          updated_at: '2026-10-01',
        })),
        isLoading: loading,
        isError: error,
        refetch: retry,
      };
    }
    export const usePropertiesByProject = (id, limit, opts) => ({
      data: { total: opts.mode === 'buy' ? 1 : opts.propertyType === 'condo' && id === 'project-0' ? 0 : 3 },
      isSuccess: !loading && !error,
      isLoading: loading,
      isError: error,
    });
  `,
  '@/hooks/usePropertyFilterOptions': `export const usePropertyFilterOptions=()=>({propertyTypes:[{id:'villa',labelRu:'Вилла',labelEn:'Villa'},{id:'condo',labelRu:'Кондо',labelEn:'Condo'}],isLoading:false});`,
  '@/hooks/useDistricts': `export const useDistricts=()=>({districts:['laguna','kamala','surin','bang-tao'].map(key=>({key,labelEn:'Synthetic '+key,labelRu:'Тестовый '+key,labelTh:'ตัวอย่าง '+key})),isLoading:false,isError:false});export const useDistrictLabel=()=>value=>value;`,
  '@/hooks/usePropertyQuickFilters': `export const usePropertyQuickFilters=()=>({districts:[{id:'rawai',valueKey:'rawai',labelRu:'Равай',labelEn:'Rawai'}],isLoading:false});`,
  '@/hooks/useExperiences': `import{rows,loading,error,retry}from'home-fixture';export const useExperiences=()=>({experiences:rows.map((p,i)=>({id:'experience-'+i,title_en:'Fixture island tour '+(i+1),title_ru:'Тестовый тур '+(i+1),images:['http://localhost:8080/fixture-home.svg']})),isLoading:loading,error:error?new Error('Fixture error'):null,refetch:retry});`,
  '@/hooks/useServiceMarketplace': `import{rows,loading,error,retry}from'home-fixture';export const useMarketplaceServices=()=>({data:rows.map((p,i)=>({id:'service-'+i,provider_id:'provider-'+i,name_en:'Fixture home service '+(i+1),name_ru:'Тестовая услуга '+(i+1),images:[],provider:{name:'Fixture provider '+(i+1)}})),isLoading:loading,isError:error,refetch:retry});`,
  '@/hooks/useBouquets': `import{rows,loading,error,retry}from'home-fixture';export const useBouquets=()=>({bouquets:rows.slice(0,2).map((p,i)=>({id:'bouquet-'+i,name_en:'Fixture bouquet '+(i+1),name_ru:'Тестовый букет '+(i+1),shop:{name_en:'Fixture florist',name_ru:'Тестовый флорист'}})),isLoading:loading,error:error?new Error('Fixture error'):null,refetch:retry});`,
  '@/lib/catalog/useCatalogFromDB': `import{state,loading,error,retry}from'home-fixture';const leaf=(id,path,en,ru,th)=>({id,path,status:'available',labelEn:en,labelRu:ru,labelTh:th});const rows=[{id:'cat-leisure',services:[leaf('flowers','/flowers','Flowers','Цветы','ดอกไม้')]},{id:'cat-transport',services:[leaf('transfer','/transport/airport-transfer','Transfers','Трансфер','รถรับส่ง'),leaf('fast-track','/transport/fast-track','Fast Track','Fast Track','ฟาสต์แทร็ก'),leaf('vehicle','/transport','Cars & bikes','Авто и байки','รถยนต์และมอเตอร์ไซค์')]},{id:'cat-tourism',services:[leaf('yacht','/yachts','Yachts','Яхты','เรือยอชต์')]},{id:'cat-home-services',labelEn:'Home services',labelRu:'Услуги для дома',labelTh:'บริการสำหรับบ้าน',services:[leaf('services','/services','All home services','Все услуги для дома','บริการสำหรับบ้าน')]}];export const useCatalogFromDB=()=>({categories:state==='data'?rows:[],isFromDB:state==='data',isLoading:loading,error:error?new Error('Fixture error'):null,refetch:retry});`,
  '@/integrations/supabase/client': `export const supabase=new Proxy({},{get(){throw Error('Production database forbidden')}});`,
};
// Optional ephemeral, allowlisted public-catalog snapshot for local visual QA.
// Never committed or used as a runtime fallback.
const snapshotArg = process.argv.find((arg) =>
  arg.startsWith('--catalog-snapshot='),
);
if (snapshotArg) {
  const snapshot = JSON.parse(
    await readFile(snapshotArg.split('=').slice(1).join('='), 'utf8'),
  );
  virtual['home-fixture'] =
    `const params=new URLSearchParams(location.search);export const lang=params.get('lang')||'en';export const state=params.get('state')||'data';export const loading=false,error=false,retry=()=>{};export const catalog=${JSON.stringify(snapshot)};export const projects=catalog.projects;export const rows=projects;`;
  virtual['@/hooks/useOffplanProjects'] = `import{catalog}from'home-fixture';export const useOffplanProjects=()=>({data:catalog.offplanProjects??[],isLoading:false,isError:false,refetch:()=>{}});`;
  virtual['@/hooks/useProperties'] =
    `import{catalog}from'home-fixture';export const useProperties=(filters={})=>({data:filters.listingType==='sale'?(catalog.saleHomes??catalog.homes.filter(home=>home.listing_type==='sale')):catalog.homes,isLoading:false,isError:false,refetch:()=>{}});export const usePropertiesByProject=()=>({data:{total:0},isSuccess:true,isLoading:false,isError:false});`;
  virtual['@/hooks/useExperiences'] =
    `import{catalog}from'home-fixture';export const useExperiences=()=>({experiences:catalog.experiences,isLoading:false,error:null,refetch:()=>{}});`;
  virtual['@/hooks/useServiceMarketplace'] =
    `import{catalog}from'home-fixture';export const useMarketplaceServices=()=>({data:catalog.services,isLoading:false,isError:false,refetch:()=>{}});`;
  virtual['@/hooks/useBouquets'] =
    `import{catalog}from'home-fixture';export const useBouquets=()=>({bouquets:catalog.flowers,isLoading:false,error:null,refetch:()=>{}});`;
}
if(snapshotArg) virtual['@/lib/catalog/useCatalogFromDB'] = `import{catalog}from'home-fixture';export const useCatalogFromDB=()=>({categories:catalog.categories||[],isFromDB:true,isLoading:false,error:null,refetch:()=>{}});`;
const result = await build({
  stdin: {
    contents: `import React from'react';import{setFocusModeActive}from'${root}/src/lib/focus/focusMode.ts';setFocusModeActive(false);import{createRoot}from'react-dom/client';import{QueryClient,QueryClientProvider}from'@tanstack/react-query';import{MemoryRouter,useLocation}from'react-router-dom';import Landing from'@/pages/Landing';import{UnifiedChatFAB}from'@/components/chat/UnifiedChatFAB';function Fixture(){const loc=useLocation();return <><Landing/><UnifiedChatFAB/><output hidden data-testid="location">{loc.pathname+loc.search}</output></>;}const client=new QueryClient({defaultOptions:{queries:{retry:false}}});client.setQueryData(['feature-flags'],{home_v2:false});createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><Fixture/></MemoryRouter></QueryClientProvider>);`,
    loader: 'tsx',
    resolveDir: root,
  },
  bundle: true,
  outfile: path.join(output, 'fixture.js'),
  jsx: 'automatic',
  format: 'esm',
  metafile: true,
  loader: { '.webp': 'file', '.png': 'file', '.svg': 'file' },
  define: {
    'process.env.NODE_ENV': '"production"',
    'import.meta.env.DEV': 'false',
    'import.meta.env.VITE_SUPABASE_URL': '"http://127.0.0.1:54321"',
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': '"isolated-verification-placeholder"',
  },
  plugins: [
    {
      name: 'isolated-home',
      setup(b) {
        b.onResolve({ filter: /.*/ }, (args) => {
          if (Object.hasOwn(virtual, args.path))
            return { path: args.path, namespace: 'fixture' };
          if (args.path.startsWith('@/')) {
            const base = path.join(root, 'src', args.path.slice(2));
            const resolved = [
              base,
              base + '.ts',
              base + '.tsx',
              path.join(base, 'index.ts'),
              path.join(base, 'index.tsx'),
            ].find((p) => existsSync(p) && statSync(p).isFile());
            if (!resolved) throw Error('Unresolved ' + args.path);
            return { path: resolved };
          }
        });
        b.onLoad({ filter: /.*/, namespace: 'fixture' }, (args) => ({
          contents: virtual[args.path],
          loader: 'tsx',
          resolveDir: root,
        }));
      },
    },
  ],
});
if (
  Object.keys(result.metafile.inputs).some(
    (p) =>
      !p.startsWith('fixture:') && /integrations\/supabase\/client/.test(p),
  )
)
  throw Error('Production client included');
// Compile the same stylesheet stack as the actual app entry and Landing.
const styleSources = ['src/index.css', 'src/styles/cinematic-home.css', 'src/styles/premium-public.css',
  'src/styles/homepage-refinement.css', 'src/styles/home-reference.css', 'src/styles/home-mobile-polish.css', 'src/styles/home-funnel.css', 'src/styles/marketplace-unity.css', 'src/styles/rental-landing.css'];
const compiledIndex = process.env.HOME_GALLERY_INDEX_CSS;
const css = await Promise.all(styleSources.map(async (file, index) => {
  if (compiledIndex) return readFile(index === 0 ? compiledIndex : path.join(root, file), 'utf8');
  const response = await fetch(cssOrigin + '/' + file + '?direct');
  if (!response.ok) throw Error('Missing CSS ' + file);
  return response.text();
}));
await writeFile(path.join(output, 'fixture.css'), css.join('\n'));
await writeFile(path.join(output,'source-receipt.json'),JSON.stringify({mode:'Synthetic public data; actual homepage components; no production mutations; local fallback fonts',sources:await Promise.all(['src/pages/Landing.tsx','src/components/home/HomeGallery.tsx','src/components/home/HomeEventsPreview.tsx','src/components/home/HomeCatalogGalleries.tsx','src/components/home/HomeDiscoveryPreview.tsx','src/components/property/RentalCommunities.tsx','src/components/home/HomeDiscoverySearch.tsx','src/components/home/HomeSearchDateRange.tsx','src/lib/propertySearchQuery.ts','src/lib/services/publicServiceCategories.ts',...styleSources].map(async file=>({file,sha256:(await import('node:crypto')).createHash('sha256').update(await readFile(path.join(root,file))).digest('hex')})))},null,2));
await writeFile(
  path.join(output, 'fixture.html'),
  '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>',
);
if (!process.argv.includes('--build-only')) {
  const r = spawnSync(
    process.platform === 'win32' ? 'python' : 'python3',
    [path.join(root, 'scripts/qa/homepage-galleries-ui.py'), output],
    { stdio: 'inherit' },
  );
  process.exitCode = r.status ?? 1;
}
