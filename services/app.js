/*
 * ISMC Services · standalone, dependency-free JavaScript
 * To connect a service, enter its VERIFIED URL in SERVICE_LINKS below.
 * URLs intentionally left blank show a service-details dialog instead.
 */
const SERVICE_LINKS = {
  finetune: '',
  benchmark: '',
  asr: 'https://ai.ismc.ir/asr/', // Set this only after verifying the real ASR landing URL
  ocr: 'https://ai.ismc.ir/ocr/',
  rag: 'https://ai.ismc.ir/ragbench/',
  llmhub: 'https://llmhub.ai.ismc.ir/',
  dataset: '',
  gateway: ''
};

const SERVICES = [
  {
    id:'finetune', title:'پایپ‌لاین فاین‌تیون', en:'FINE-TUNING PIPELINE', category:'توسعه مدل', filter:'model', icon:'layers',
    description:'سفارشی‌سازی و تنظیم دقیق مدل‌های زبانی برای کاربردهای تخصصی و داده‌های اختصاصی.',
    details:'یک مسیر متمرکز برای مدیریت فرآیند تنظیم دقیق مدل؛ از آماده‌سازی داده و انتخاب تنظیمات تا اجرای آموزش و بررسی خروجی‌ها.',
    uses:['انتخاب مدل پایه و آماده‌سازی داده آموزشی','پیکربندی و اجرای مراحل فاین‌تیون','بررسی خروجی و نتیجه آموزش']
  },
  {
    id:'benchmark', title:'پایپ‌لاین بنچمارک', en:'BENCHMARK PIPELINE', category:'ارزیابی مدل', filter:'model', icon:'chart',
    description:'ارزیابی ساخت‌یافته و مقایسه عملکرد مدل‌ها با معیارها و مجموعه‌آزمون‌های مشخص.',
    details:'سامانه‌ای برای اجرای ارزیابی‌های قابل تکرار و مشاهده و مقایسه نتایج مدل‌ها در سناریوهای مختلف.',
    uses:['تعریف سناریو و مجموعه‌آزمون','مقایسه عملکرد مدل‌ها و خروجی‌ها','بررسی سنجه‌ها و گزارش نتایج']
  },
  {
    id:'asr', title:'تبدیل گفتار به متن', en:'ASR · SPEECH TO TEXT', category:'پردازش صوت', filter:'media', icon:'wave',
    description:'تبدیل محتوای صوتی به متن فارسی، مناسب برای استفاده در جریان‌های کاری و پژوهشی.',
    details:'سرویس تشخیص خودکار گفتار برای تبدیل فایل صوتی و صدای ضبط‌شده به متن؛ ورودی و خروجی دقیق طبق مستندات سرویس تعیین می‌شود.',
    uses:['پیاده‌سازی محتوای صوتی و گفت‌وگوها','پردازش صوت در سامانه‌های سازمانی','استفاده از نتایج در تحلیل متن و جست‌وجو']
  },
  {
    id:'ocr', title:'استخراج متن از تصویر', en:'OCR · DOCUMENT INTELLIGENCE', category:'پردازش سند', filter:'media', icon:'scan',
    description:'استخراج متن از تصاویر و اسناد اسکن‌شده برای تبدیل محتوای تصویری به داده قابل پردازش.',
    details:'بخش OCR برای دریافت تصویر و اسناد و استخراج محتوای متنی آن‌ها طراحی شده است. ویژگی‌های دقیق پس از اتصال سرویس ثبت می‌شوند.',
    uses:['تبدیل سند اسکن‌شده به متن','آماده‌سازی محتوای استخراج‌شده برای جست‌وجو','پردازش متن در گردش‌کارهای دیجیتال']
  },
  {
    id:'rag',
    title:'سامانه ارزیابی و بنچمارک RAG',
    en:'RAG BENCHMARK PLATFORM',
    category:'بازیابی و ارزیابی دانش',
    filter:'platform',
    icon:'file-search',
    description:'آزمایش، ارزیابی و مقایسه معماری‌های بازیابی دانش و تولید پاسخ مبتنی بر اسناد.',
    details:'بستر تخصصی ارزیابی عملکرد سامانه‌های RAG با استفاده از مجموعه‌داده‌های اختصاصی، معیارهای ارزیابی و گزارش‌های تحلیلی.',
    uses:[
      'ساخت و مدیریت مجموعه‌داده‌های ارزیابی',
      'تولید هوشمند سؤال از اسناد',
      'آزمایش معماری‌های مختلف RAG',
      'ارزیابی دقت و کیفیت پاسخ‌ها',
      'مقایسه عملکرد معماری‌ها',
      'تحلیل نتایج و گزارش‌های گرافیکی'
    ]
  },
  {
    id:'llmhub', title:'مرکز مدل‌های زبانی', en:'LLMHUB · MODEL WORKSPACE', category:'دسترسی به مدل‌ها', filter:'platform', icon:'boxes',
    description:'فضای یکپارچه برای کار با مدل‌های زبانی و استفاده از امکانات آن‌ها در یک محیط متمرکز.',
    details:'درگاه مرکزی تعامل با مدل‌های زبان و امکانات مرتبط؛ دسترسی و قابلیت‌ها بر اساس سیاست‌های سامانه اصلی تعیین می‌شود.',
    uses:['گفت‌وگو و آزمایش مدل‌های موجود','مدیریت نقطه ورود به مدل‌های مختلف','استفاده در پروژه‌ها و کارهای روزمره']
  },
  {
    id:'dataset', title:'پایپ‌لاین تولید داده', en:'DATASET GENERATION PIPELINE', category:'تولید داده', filter:'model', icon:'database',
    description:'آماده‌سازی، تولید و سازمان‌دهی داده‌های موردنیاز برای آموزش، آزمون و توسعه مدل‌ها.',
    details:'فرآیند تهیه و مدیریت داده برای استفاده در چرخه توسعه و ارزیابی مدل‌های هوش مصنوعی.',
    uses:['تولید و آماده‌سازی مجموعه‌داده','ساخت داده‌های آموزشی و ارزیابی','بررسی ساختار و کیفیت داده']
  },
  {
    id:'gateway', title:'درگاه API مدل‌ها', en:'AI MODEL API GATEWAY', category:'زیرساخت و یکپارچه‌سازی', filter:'platform', icon:'cloud',
    description:'مسیر یکپارچه اتصال به مدل‌های هوش مصنوعی برای استفاده در نرم‌افزارها و سامانه‌ها.',
    details:'معرفی درگاه دسترسی مبتنی بر API به مدل‌ها و سرویس‌ها؛ نشانی API و نحوه احراز هویت از سامانه اصلی دریافت می‌شود.',
    uses:['اتصال برنامه‌ها به مدل‌های هوش مصنوعی','استفاده از رابط‌های برنامه‌نویسی سازگار','یکپارچه‌سازی خدمات AI در محصولات']
  }
];

const el = (id) => document.getElementById(id);
const faNumber = (n) => String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const escapeHTML = (text) => String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const icon = (name, classes = 'icon') => `<svg class="${classes}" aria-hidden="true"><use href="#i-${escapeHTML(name)}"></use></svg>`;
const filterButtons = [...document.querySelectorAll('[data-filter]')];
let currentFilter = 'all';
let previousFocus = null;
let toastTimeout;
let observer;

function showToast(text) {
  const toast = el('toast');
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 4000);
}
function bindObserver(){
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.animate-reveal').forEach(item => item.classList.add('is-visible'));
    return;
  }
  observer ??= new IntersectionObserver((entries, self) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        self.unobserve(entry.target);
      }
    });
  },{threshold:0.09,rootMargin:'0px 0px 60px 0px'});
  document.querySelectorAll('.animate-reveal:not(.is-visible)').forEach(item => observer.observe(item));
}

function getMatches(){
  const search = el('serviceSearch').value.trim().toLocaleLowerCase('fa');
  return SERVICES.filter(s => {
    if (currentFilter !== 'all' && s.filter !== currentFilter) return false;
    return [s.title,s.en,s.category,s.description,s.details,...s.uses]
      .join(' ').toLocaleLowerCase('fa').includes(search);
  });
}
function renderServices(){
  const matches = getMatches();
  el('resultCaption').textContent = `${faNumber(matches.length)} خدمت ${currentFilter === 'all' ? 'در این مجموعه' : 'در این دسته‌بندی'}`;
  el('emptyState').hidden = matches.length !== 0;
  el('serviceGrid').innerHTML = matches.map((s,index) => `
    <article class="service-card animate-reveal" style="transition-delay:${Math.min(index%4,3)*55}ms">
      <div class="card-top"><span class="card-category">${escapeHTML(s.category)}</span><span class="card-num">${String(index+1).padStart(2,'0')}</span></div>
      <div class="card-art"><span class="art-ring"></span>${icon(s.icon)}</div>
      <h3 class="card-title">${escapeHTML(s.title)}</h3>
      <div class="card-en" dir="ltr">${escapeHTML(s.en)}</div>
      <p class="card-desc">${escapeHTML(s.description)}</p>
      <div class="card-footer"><button class="card-action" type="button" data-service="${escapeHTML(s.id)}" aria-label="مشاهده جزئیات ${escapeHTML(s.title)}">جزئیات سرویس ${icon('arrow')}</button><span class="card-arrow">${icon('arrow-up')}</span></div>
    </article>`).join('');
  bindObserver();
}
function setFilter(next){
  currentFilter = next;
  filterButtons.forEach(button => {
    const selected = button.dataset.filter === next;
    button.classList.toggle('is-selected',selected);
    button.setAttribute('aria-pressed',String(selected));
  });
  renderServices();
}
function showService(id){
  const service = SERVICES.find(s => s.id === id);
  if (!service) return;
  previousFocus = document.activeElement;
  el('modalIcon').innerHTML = icon(service.icon);
  el('modalEnglish').textContent = service.en;
  el('modalCategory').textContent = service.category;
  el('modalTitle').textContent = service.title;
  el('modalDescription').textContent = service.details;
  el('modalFeatures').innerHTML = service.uses.map(x=>`<li>${escapeHTML(x)}</li>`).join('');
  const url = SERVICE_LINKS[service.id];
  el('modalGo').hidden = !url;
  if(url) {
    el('modalGo').href = url;
    el('modalGo').target = '_blank';
    el('modalGo').rel = 'noopener noreferrer';
    el('modalNotice').dir = 'ltr';
    el('modalNotice').textContent = url;
  } else {
    el('modalGo').removeAttribute('href');
    el('modalNotice').dir = 'rtl';
    el('modalNotice').innerHTML = icon('info')+'آدرس دسترسی هنوز ثبت نشده است؛ پس از تأیید توسط تیم فنی اضافه می‌شود.';
  }
  el('serviceModal').hidden = false;
  document.body.style.overflow = 'hidden';
  el('closeModal').focus();
}
function closeService(){
  el('serviceModal').hidden = true;
  document.body.style.overflow = '';
  previousFocus?.focus();
}
function closeMobileNav(){
  el('navLinks').classList.remove('open');
  el('menuToggle').setAttribute('aria-expanded','false');
  el('menuToggle').setAttribute('aria-label','باز کردن منو');
}

// Events — all intentional controls do real work.
el('serviceGrid').addEventListener('click',ev=>{
  const button = ev.target.closest('[data-service]');
  if (button) showService(button.dataset.service);
});
filterButtons.forEach(b=>b.addEventListener('click',()=>setFilter(b.dataset.filter)));
el('serviceSearch').addEventListener('input',renderServices);
el('resetFilters').addEventListener('click',()=>{el('serviceSearch').value='';setFilter('all');el('serviceSearch').focus()});
el('headerSearch').addEventListener('click',()=>{el('services').scrollIntoView({behavior:'smooth'});setTimeout(()=>el('serviceSearch').focus({preventScroll:true}),420)});
el('menuToggle').addEventListener('click',()=>{
  const isOpen = el('navLinks').classList.toggle('open');
  el('menuToggle').setAttribute('aria-expanded',String(isOpen));
  el('menuToggle').setAttribute('aria-label',isOpen?'بستن منو':'باز کردن منو');
});
el('navLinks').querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMobileNav));
document.querySelectorAll('[data-pending]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();showToast(a.dataset.pending)}));
document.querySelectorAll('[data-jump-filter]').forEach(a=>a.addEventListener('click',()=>{setFilter(a.dataset.jumpFilter);el('serviceSearch').value='';renderServices()}));
el('closeModal').addEventListener('click',closeService);
el('serviceModal').addEventListener('click',ev=>{if(ev.target===el('serviceModal'))closeService()});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'){
    if(!el('serviceModal').hidden){closeService();return;}
    closeMobileNav();
    if(document.activeElement===el('serviceSearch')) el('serviceSearch').blur();
  }
  if(ev.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName) && el('serviceModal').hidden){
    ev.preventDefault();el('services').scrollIntoView();el('serviceSearch').focus({preventScroll:true});
  }
  if(ev.key==='Tab'&&!el('serviceModal').hidden){
    const focusable=[...el('serviceModal').querySelectorAll('button:not([hidden]),a[href]:not([hidden])')];
    if(!focusable.length)return;
    if(ev.shiftKey&&document.activeElement===focusable[0]){focusable.at(-1).focus();ev.preventDefault()}
    else if(!ev.shiftKey&&document.activeElement===focusable.at(-1)){focusable[0].focus();ev.preventDefault()}
  }
});

function setTheme(theme){
  document.documentElement.dataset.theme=theme;
  el('themeToggle').setAttribute('aria-label',theme==='light'?'فعال کردن حالت تاریک':'فعال کردن حالت روشن');
  try{localStorage.setItem('ismc-services-theme',theme)}catch{}
}
try{const stored=localStorage.getItem('ismc-services-theme');if(stored==='light')setTheme('light')}catch{}
el('themeToggle').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='light'?'dark':'light'));

renderServices();
bindObserver();
