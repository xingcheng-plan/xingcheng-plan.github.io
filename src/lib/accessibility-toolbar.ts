type Settings = { open: boolean; zoom: number; pointer: boolean; guides: boolean; screen: boolean };
export function initializeAccessibilityToolbar() {
  const toolbar = document.querySelector<HTMLElement>('#assist-toolbar')!;
  const toggle = document.querySelector<HTMLButtonElement>('[data-assist-toggle]')!;
  const shell = document.querySelector<HTMLElement>('.site-shell')!;
  const main = document.querySelector<HTMLElement>('main')!;
  const screen = document.querySelector<HTMLElement>('[data-assist-screen]')!;
  const readout = document.querySelector<HTMLElement>('[data-assist-text]')!;
  const guides = document.querySelector<HTMLElement>('[data-assist-guides]')!;
  const status = document.querySelector<HTMLElement>('[data-assist-status]')!;
  if (!toolbar || !toggle || !shell || !main || !screen || !readout || !guides || !status) return;
  const defaults: Settings = { open:false, zoom:100, pointer:false, guides:false, screen:false };
  let settings = { ...defaults };
  try {
    const saved = JSON.parse(sessionStorage.getItem('xingcheng-reading') || 'null');
    if (saved && typeof saved === 'object') settings = {
      open:saved.open === true, zoom:[100,110,120,130,140,150,160,170,180,190,200].includes(saved.zoom)?saved.zoom:100,
      pointer:saved.pointer === true,guides:saved.guides === true,screen:saved.screen === true,
    };
  } catch { /* Reading aids also work when browser storage is unavailable. */ }
  let sound = false;
  let continuous = false;
  let speechRun = 0;
  let lastText = '';
  let traditional = false;
  let showPinyin = false;
  let readingData: { pinyin:Record<string,string>; traditional:Record<string,string> } | undefined;
  let readingPromise: Promise<void> | undefined;
  const traditionalButton = screen.querySelector<HTMLButtonElement>('[data-screen-traditional]')!;
  const pinyinButton = screen.querySelector<HTMLButtonElement>('[data-screen-pinyin]')!;
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  const buttons = (name:string) => toolbar.querySelector<HTMLButtonElement>(`[data-assist="${name}"]`)!;
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  function announce(text:string) { status.textContent = text; }
  function cancelSpeech() { speechRun++;synth?.cancel(); }
  function renderScreen() {
    const original = lastText || '将鼠标移到正文或使用键盘定位。';
    traditionalButton.textContent = traditional ? '简体' : '繁体';
    traditionalButton.setAttribute('aria-label',traditional ? '切换为简体' : '切换为繁体');
    traditionalButton.setAttribute('aria-pressed',String(traditional));
    pinyinButton.setAttribute('aria-pressed',String(showPinyin));
    readout.replaceChildren();
    for (const char of original) {
      const displayChar = traditional ? (readingData?.traditional[char] || char) : char;
      const pronunciation = showPinyin ? readingData?.pinyin[char]?.split(',')[0] : undefined;
      if (pronunciation && pronunciation !== 'null' && /\p{Script=Han}/u.test(char)) {
        const ruby = document.createElement('ruby');
        ruby.append(document.createTextNode(displayChar));
        const rt = document.createElement('rt');rt.textContent=pronunciation;ruby.append(rt);readout.append(ruby);
      } else readout.append(document.createTextNode(displayChar));
    }
    if (!readingData && (traditional || showPinyin)) {
      readingPromise ??= import('../data/assist-reading.json').then(module => {
        readingData = module.default;
        renderScreen();
      }).catch(() => {
        readingPromise=undefined;traditional=false;showPinyin=false;renderScreen();announce('文字转换资源加载失败，请重试。');
      });
    }
  }
  function speak(text:string) {
    cancelSpeech();
    if (!sound || !synth || !('SpeechSynthesisUtterance' in window)) return;
    const chunks = text.match(/[^。！？\n]{1,160}[。！？\n]?/g) || [];
    const run = speechRun;
    function next(index:number) {
      if (run !== speechRun || !sound || index >= chunks.length) return;
      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      utterance.lang = 'zh-CN';utterance.rate = 1;
      const voice = synth!.getVoices().find(v => /^zh/i.test(v.lang));
      if (voice) utterance.voice = voice;
      utterance.onend = () => next(index+1);
      utterance.onerror = () => { if (run === speechRun) announce('语音播放未完成，可重新开启声音或使用设备读屏软件。'); };
      synth!.speak(utterance);
    }
    next(0);
  }
  function apply() {
    toolbar.hidden = !settings.open;
    toggle.setAttribute('aria-expanded',String(settings.open));
    toggle.textContent = settings.open ? '关闭辅助工具' : '开启辅助工具';
    // Scale site content only; controls remain available at their original size.
    shell.style.setProperty('zoom',String(settings.open ? settings.zoom/100 : 1));
    document.body.toggleAttribute('data-assist-zoomed',settings.open && settings.zoom > 100);
    document.body.classList.toggle('assist-large-pointer',settings.open && settings.pointer);
    document.body.classList.toggle('assist-screen-open',settings.open && settings.screen);
    guides.hidden = !(settings.open && settings.guides);
    screen.hidden = !(settings.open && settings.screen);
    for (const key of ['pointer','guides','screen'] as const) buttons(key).setAttribute('aria-pressed',String(settings[key]));
    buttons('sound').setAttribute('aria-pressed',String(sound));
    buttons('sound').querySelector('img')!.src = sound ? '/eagle/accessibility/sound_big.svg' : '/eagle/accessibility/sound3.svg';
    buttons('reading').setAttribute('aria-label',`阅读方式：${continuous?'连续朗读':'指读'}`);
    buttons('reading').title = `当前为${continuous?'连续朗读':'指读'}，点击切换阅读方式`;
    buttons('enlarge').disabled = settings.zoom >= 200;
    buttons('shrink').disabled = settings.zoom <= 100;
    try { sessionStorage.setItem('xingcheng-reading',JSON.stringify(settings)); } catch { /* Optional persistence. */ }
  }
  function close() {
    clearTimeout(hoverTimer);cancelSpeech();sound=false;settings={...defaults};continuous=false;lastText='';traditional=false;showPinyin=false;renderScreen();apply();toggle.focus();announce('已退出辅助工具，恢复默认显示。');
  }
  toggle.addEventListener('click',() => {
    if(settings.open) {close();return;}
    settings.open=true;apply();buttons('reset').focus();announce('辅助工具已开启，可按 Tab 浏览功能，按 Esc 退出。');
  });
  toolbar.addEventListener('click',event => {
    const button=(event.target as Element).closest<HTMLButtonElement>('[data-assist]');
    if (!button) return;
    const action=button.dataset.assist;
    if(action==='exit'){close();return;}
    if(action==='reset'){
      clearTimeout(hoverTimer);cancelSpeech();sound=false;continuous=false;lastText='';settings={...defaults,open:true};
      traditional=false;showPinyin=false;renderScreen();announce('已重置阅读设置。');
    }
    if(action==='sound'){
      if(!synth || !('SpeechSynthesisUtterance' in window)){announce('当前浏览器不支持网页语音，请使用设备读屏软件。');return;}
      sound=!sound;
      if(sound){speak(continuous?main.innerText:'声音已开启，当前为指读模式。');announce('声音已开启。');}
      else {cancelSpeech();announce('声音已关闭。');}
    }
    if(action==='reading'){
      continuous=!continuous;clearTimeout(hoverTimer);cancelSpeech();
      announce(`已切换为${continuous?'连续朗读':'指读'}${sound?'':'，开启声音后开始朗读'}。`);
      if(sound && continuous) speak(main.innerText);
    }
    if(action==='enlarge' || action==='shrink'){
      settings.zoom=Math.max(100,Math.min(200,settings.zoom+(action==='enlarge'?10:-10)));announce(`页面缩放 ${settings.zoom}%。`);
    }
    if(action==='pointer' || action==='guides' || action==='screen'){
      settings[action]=!settings[action];announce(`${button.innerText}已${settings[action]?'开启':'关闭'}。`);
      if(action==='screen') {
        if(!settings.screen){traditional=false;showPinyin=false;}
        renderScreen();
      }
    }
    apply();
  });
  traditionalButton.addEventListener('click',() => {traditional=!traditional;renderScreen();announce(`显示屏已切换为${traditional?'繁体':'简体'}。`);});
  pinyinButton.addEventListener('click',() => {showPinyin=!showPinyin;renderScreen();announce(`拼音已${showPinyin?'开启，单字读音仅供参考':'关闭'}。`);});
  screen.querySelector<HTMLButtonElement>('[data-screen-close]')!.addEventListener('click',() => {
    settings.screen=false;traditional=false;showPinyin=false;renderScreen();apply();buttons('screen').focus();announce('显示屏已关闭。');
  });
  document.addEventListener('keydown',event => {
    if(event.key==='Escape' && settings.open){event.preventDefault();close();}
  });
  function readTarget(target:Element | null) {
    if(!settings.open || !target || !main.contains(target)) return;
    const readable=target.closest<HTMLElement>('p,li,h1,h2,h3,h4,a,button,figcaption,td,th');
    const image=target.closest<HTMLImageElement>('img');
    const text=image?.alt?.trim() ? `图片：${image.alt.trim()}` : readable?.innerText?.trim();
    if(!text || text===lastText) return;
    lastText=text;
    if(settings.screen) renderScreen();
    clearTimeout(hoverTimer);
    if(sound && !continuous) hoverTimer=setTimeout(()=>speak(text),350);
  }
  main.addEventListener('pointermove',event=>{
    if(settings.open && settings.guides){guides.style.setProperty('--assist-x',event.clientX+'px');guides.style.setProperty('--assist-y',event.clientY+'px');}
    readTarget(event.target as Element);
  });
  main.addEventListener('pointerleave',()=>{clearTimeout(hoverTimer);});
  main.addEventListener('focusin',event=>{
    const target=event.target as HTMLElement;
    if(settings.open && settings.guides){const r=target.getBoundingClientRect();guides.style.setProperty('--assist-x',r.x+r.width/2+'px');guides.style.setProperty('--assist-y',r.y+r.height/2+'px');}
    readTarget(target);
  });
  window.addEventListener('pagehide',()=>{clearTimeout(hoverTimer);cancelSpeech();});
  apply();
}
