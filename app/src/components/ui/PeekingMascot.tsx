'use client';

import { useEffect, useId, useRef, useState } from 'react';

type Phase = 'hidden' | 'peek' | 'retreat' | 'flee';
type Scene = { phase: Phase; side: 'left' | 'right'; top: number; phrase: string };
const phrases = ['Burn the chat!', '0 LLM tokens!', 'Check margin!', 'Forge smarter!', 'Spot demand!'];
const random = (min: number, max: number) => min + Math.random() * (max - min);

export function PeekingMascot() {
  const id = useId();
  const [enabled, setEnabled] = useState(false);
  const [scene, setScene] = useState<Scene>({ phase: 'hidden', side: 'right', top: 50, phrase: phrases[0] });
  const flee = useRef<() => void>(() => {});
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setTimeout> | undefined;
    let phase: Phase = 'hidden';
    let disposed = false;
    function clear() { if (timer !== undefined) clearTimeout(timer); }
    function later(fn: () => void, ms: number) { clear(); timer = setTimeout(() => { if (!disposed && !media.matches) fn(); }, ms); }
    function hide() {
      phase = 'hidden';
      setScene(s => ({ ...s, phase: 'hidden' }));
      later(peek, random(12000, 22000));
    }
    function retreat() {
      phase = 'retreat';
      setScene(s => ({ ...s, phase: 'retreat' }));
      later(hide, 650);
    }
    function peek() {
      phase = 'peek';
      setScene({ phase, side: Math.random() < .5 ? 'left' : 'right', top: random(25, 70), phrase: phrases[Math.floor(Math.random() * phrases.length)] ?? phrases[0] });
      later(retreat, random(5000, 7000));
    }
    function sync() {
      clear(); phase = 'hidden';
      setScene(s => ({ ...s, phase: 'hidden' }));
      setEnabled(!media.matches);
      if (!media.matches) later(peek, 3500);
    }
    flee.current = () => {
      if (phase !== 'peek') return;
      phase = 'flee';
      setScene(s => ({ ...s, phase: 'flee' }));
      later(hide, 460);
    };
    media.addEventListener('change', sync);
    sync();
    return () => { disposed = true; clear(); media.removeEventListener('change', sync); flee.current = () => {}; };
  }, []);
  if (!enabled || scene.phase === 'hidden') return null;
  const paint = (name: string) => `url(#${id}-${name})`;
  return (
    <div aria-hidden="true" className={`tf-mascot-root tf-mascot-${scene.side} tf-mascot-${scene.phase}`} style={{ top: `clamp(80px, ${scene.top}%, calc(100% - 125px))` }}>
      <style>{css}</style>
      <div className="tf-mascot-travel">
        <div className="tf-mascot-pill">{scene.phase === 'flee' ? 'Eek! 💨' : scene.phrase}</div>
        <div className="tf-mascot-tilt">
        <svg onMouseEnter={() => flee.current()} onPointerDown={() => flee.current()} className="tf-mascot-art" viewBox="0 0 260 330" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`${id}-skin`} x1="80" y1="65" x2="200" y2="200" gradientUnits="userSpaceOnUse"><stop stopColor="#fff1cf"/><stop offset=".55" stopColor="#ffc48e"/><stop offset="1" stopColor="#e98159"/></linearGradient>
            <linearGradient id={`${id}-hair`} x1="140" y1="5" x2="155" y2="110" gradientUnits="userSpaceOnUse"><stop stopColor="#ffe38a"/><stop offset=".45" stopColor="#ff8a35"/><stop offset="1" stopColor="#f43f5e"/></linearGradient>
            <linearGradient id={`${id}-hood`} x1="95" y1="165" x2="240" y2="265" gradientUnits="userSpaceOnUse"><stop stopColor="#414c62"/><stop offset=".5" stopColor="#222a3b"/><stop offset="1" stopColor="#101522"/></linearGradient>
            <linearGradient id={`${id}-rim`} x1="80" y1="40" x2="225" y2="190" gradientUnits="userSpaceOnUse"><stop stopColor="#fff6d9"/><stop offset=".55" stopColor="#ffc18a" stopOpacity=".25"/><stop offset="1" stopColor="#ff795c" stopOpacity="0"/></linearGradient>
            <linearGradient id={`${id}-flameCore`} x1="150" y1="18" x2="150" y2="80" gradientUnits="userSpaceOnUse"><stop stopColor="#fff9d8"/><stop offset="1" stopColor="#ffb43f"/></linearGradient>
            <radialGradient id={`${id}-iris`}><stop stopColor="#a65b39"/><stop offset="1" stopColor="#38232e"/></radialGradient>
            <radialGradient id={`${id}-blush`}><stop stopColor="#f43f5e" stopOpacity=".6"/><stop offset="1" stopColor="#f43f5e" stopOpacity="0"/></radialGradient>
          </defs>
          <g className="tf-mascot-sparks" strokeLinecap="round">
            <path d="M67 42 v12 M61 48 h12" stroke="#ffb46e" strokeWidth="2.5"/>
            <path d="M230 40 v8 M226 44 h8" stroke="#67e8f9" strokeWidth="2"/>
            <circle cx="82" cy="24" r="2.5" fill="#ff6b2c"/><circle cx="218" cy="13" r="2" fill="#ffd9a0"/>
          </g>
          <g className="tf-mascot-bob" strokeLinejoin="round" strokeLinecap="round">
            <path d="M137 177 C105 176 83 201 83 233 L92 340 H260 V199 C230 179 204 176 190 177Z" fill={paint('hood')} stroke="#111622" strokeWidth="4"/>
            <path d="M94 258 Q129 242 156 258 L174 340 H94Z" fill="#0e1420" opacity=".65"/>
            <path d="M157 225 L157 340" stroke="#080c14" strokeWidth="2.5"/><path d="M160 227 L160 340" stroke="#667085" strokeOpacity=".35"/>
            <path d="M164 229 h5 v8 h-5Z" fill="#aab3c2" stroke="#141a26" strokeWidth="1.5"/>
            <path d="M91 232 Q90 204 114 191" stroke="#06b6d4" strokeOpacity=".65" strokeWidth="2.5"/>
            <path d="M140 155 L137 185 Q156 207 180 184 L179 155" fill={paint('skin')} stroke="#a85b46" strokeWidth="3"/>
            <path d="M123 176 Q101 186 119 207 L156 225 L194 203 Q212 185 190 175 L178 187 Q156 204 138 184Z" fill="#151b29" stroke="#4a5366" strokeWidth="3"/>
            <path d="M139 211 L132 245 M177 211 L183 245" stroke="#9ca5b4" strokeWidth="3"/><path d="M132 241 v6 M183 241 v6" stroke="#ff6b2c" strokeWidth="4"/>
            <rect x="193" y="219" width="29" height="32" rx="10" fill="#101521" stroke="#ff6b2c" strokeOpacity=".45"/>
            <path d="M204 224 C196 235 198 244 207 246 C218 246 221 234 211 229 L211 236 Q205 234 204 224Z" fill="#ff6b2c" stroke="#ffcf91" strokeWidth="1.5" className="tf-mascot-badge"/>
            <g className="tf-mascot-wave">
              <path d="M106 207 Q75 214 57 184 L42 158" stroke="#101522" strokeWidth="31"/><path d="M106 207 Q75 214 57 184 L42 158" stroke={paint('hood')} strokeWidth="25"/><path d="M49 171 L35 153" stroke="#59647a" strokeWidth="24"/>
              <path d="M30 157 C19 150 12 139 10 128 Q9 122 15 121 Q20 120 25 132 L20 108 Q19 101 25 100 Q31 99 33 108 L39 126 L38 99 Q38 92 44 92 Q50 92 50 100 L52 126 L57 106 Q59 100 65 102 Q70 104 68 111 L64 137 Q74 126 80 132 Q85 138 77 145 L61 160 Q48 171 30 157Z" fill={paint('skin')} stroke="#a85b46" strokeWidth="2.8"/>
              <path d="M29 143 Q42 132 56 143 M39 151 Q45 145 53 148" stroke="#c57b5c" strokeWidth="2"/>
              <path d="M8 93 Q0 106 3 119 M73 87 Q83 94 85 107" stroke="#ff9b61" strokeWidth="2.5" opacity=".7"/>
            </g>
            <path d="M92 95 Q70 86 72 112 Q74 135 96 131 M214 95 Q237 86 235 112 Q233 135 213 131" fill={paint('skin')} stroke="#a85b46" strokeWidth="3"/>
            <path d="M89 76 C99 49 130 43 157 45 C196 44 222 69 223 112 C224 151 198 179 157 180 C115 181 86 157 85 120 Q84 95 89 76Z" fill={paint('skin')} stroke="#a85b46" strokeWidth="3.5"/>
            <path d="M92 118 C89 82 111 55 145 51" stroke={paint('rim')} strokeWidth="4"/>
            <path d="M211 139 Q203 162 181 170" stroke="#fff1d0" strokeOpacity=".42" strokeWidth="2.5"/>
            <path d="M91 87 Q83 59 108 46 Q101 26 120 18 Q118 40 138 35 Q158 23 155 4 Q186 13 183 38 Q199 35 205 21 Q229 49 215 80 Q197 70 182 74 Q157 91 137 70 Q116 85 91 87Z" fill={paint('hair')} stroke="#b94d35" strokeWidth="3"/>
            <path d="M140 53 Q163 40 163 19 Q181 41 169 57 Q158 68 140 53Z" fill={paint('flameCore')} opacity=".95"/><path d="M101 66 Q108 54 121 53" stroke="#ffd398" strokeWidth="4"/>
            <path d="M185 49 Q202 43 204 34 Q214 51 207 65 Q195 60 185 49Z" fill="#ffb55d" opacity=".8"/>
            <path d="M112 45 Q118 55 133 48" stroke="#fff1ba" strokeOpacity=".7" strokeWidth="2.5"/>
            <path className="tf-mascot-brow" d="M106 96 Q120 86 134 94 M173 94 Q187 86 201 96" stroke="#713c35" strokeWidth="5"/>
            <g className="tf-mascot-eyes">
              <ellipse cx="122" cy="118" rx="20" ry="24" fill="#fff8e9" stroke="#9e5b49" strokeWidth="2"/><ellipse cx="186" cy="118" rx="20" ry="24" fill="#fff8e9" stroke="#9e5b49" strokeWidth="2"/>
              {[119,183].map(x => <g key={x} className="tf-mascot-pupil"><ellipse cx={x} cy="120" rx="13" ry="17" fill={paint('iris')}/><ellipse cx={x-1} cy="120" rx="8" ry="12" fill="#1a1724"/><circle cx={x-5} cy="113" r="5" fill="white"/><circle cx={x+5} cy="127" r="2.5" fill="#ffd4a0"/></g>)}
            </g>
            <ellipse cx="101" cy="143" rx="18" ry="11" fill={paint('blush')}/><ellipse cx="207" cy="143" rx="18" ry="11" fill={paint('blush')}/>
            <g fill="#b96b54" opacity=".6"><circle cx="94" cy="141" r="1.3"/><circle cx="100" cy="145" r="1.5"/><circle cx="106" cy="141" r="1.1"/><circle cx="201" cy="141" r="1.1"/><circle cx="207" cy="145" r="1.5"/><circle cx="213" cy="141" r="1.3"/></g>
            <path d="M150 128 Q144 137 155 138" stroke="#ce825d" strokeWidth="2.5"/>
            <g className="tf-mascot-smile"><path d="M139 148 Q155 154 171 147 Q167 167 155 166 Q144 166 139 148Z" fill="#65313a"/><path d="M147 150 Q155 153 164 150" stroke="#fff1d6" strokeWidth="4"/><path d="M150 162 Q156 157 162 162" stroke="#f87d91" strokeWidth="4"/></g>
            <ellipse className="tf-mascot-gasp" cx="155" cy="154" rx="9" ry="12" fill="#65313a"/>
          </g>
        </svg>
        </div>
        {/* Gripping hand flush against the viewport border */}
        <svg
          onMouseEnter={() => flee.current()}
          onPointerDown={() => flee.current()}
          className="tf-mascot-grip"
          viewBox="0 0 38 62"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g stroke="#a85b46" strokeWidth="2.4" strokeLinejoin="round">
            <path d="M38 6 Q14 2 10 16 L10 46 Q14 60 38 54Z" fill="#ffc48e" />
            <rect x="13" y="10" width="25" height="10.5" rx="5.2" fill="#ffd4a8" />
            <rect x="9" y="21" width="29" height="10.5" rx="5.2" fill="#ffc48e" />
            <rect x="9" y="32" width="29" height="10.5" rx="5.2" fill="#ffc48e" />
            <rect x="13" y="43" width="25" height="10.5" rx="5.2" fill="#f3a678" />
          </g>
        </svg>
      </div>
    </div>
  );
}
export default PeekingMascot;

const css = `
.tf-mascot-root{position:fixed;right:0;width:min(98px,21vw,17vh);z-index:90;pointer-events:none;transform:translateY(-50%);isolation:isolate;}
.tf-mascot-left{right:auto;left:0;--tf-mascot-dir:-1;}.tf-mascot-right{--tf-mascot-dir:1;}
.tf-mascot-travel{position:relative;will-change:transform;}
.tf-mascot-tilt{transform-origin:100% 74%;transform:translateX(14%) rotate(-40deg);}
.tf-mascot-left .tf-mascot-tilt{transform-origin:0% 74%;transform:translateX(-14%) rotate(40deg);}
.tf-mascot-grip{position:absolute;right:0;top:74%;width:19px;height:auto;pointer-events:auto;filter:drop-shadow(-2px 3px 5px rgba(0,0,0,0.6));z-index:4;}
.tf-mascot-left .tf-mascot-grip{right:auto;left:0;transform:scaleX(-1);}
.tf-mascot-art{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 6px 12px rgba(0,0,0,0.65)) drop-shadow(0 0 8px rgba(255,107,44,0.32));pointer-events:none;}
.tf-mascot-left .tf-mascot-art{transform:scaleX(-1);}
.tf-mascot-pill{position:absolute;bottom:94%;right:12%;white-space:nowrap;padding:4px 9px;border:1px solid #ff6b2c77;border-radius:999px;background:linear-gradient(145deg,#24202b,#111622);color:#ffe9d3;font:600 9.5px/1.2 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,0.55);}
.tf-mascot-left .tf-mascot-pill{right:auto;left:10%;}
.tf-mascot-peek .tf-mascot-travel{animation:tf-mascot-in .85s cubic-bezier(.18,.85,.35,1.15) both;}
.tf-mascot-retreat .tf-mascot-travel{animation:tf-mascot-out .65s cubic-bezier(.5,0,.8,.3) both;}
.tf-mascot-flee .tf-mascot-travel{animation:tf-mascot-zip .46s cubic-bezier(.5,0,.85,.4) both;}
.tf-mascot-peek .tf-mascot-bob path,.tf-mascot-peek .tf-mascot-bob ellipse,.tf-mascot-peek .tf-mascot-art>g:last-child path,.tf-mascot-peek .tf-mascot-art>g:last-child rect{pointer-events:visiblePainted;cursor:default;}
.tf-mascot-bob{transform-origin:95% 85%;animation:tf-mascot-breathe 3s ease-in-out infinite;}
.tf-mascot-wave{transform-origin:103px 207px;animation:tf-mascot-wave 2.8s ease-in-out infinite;}
.tf-mascot-eyes{transform-box:fill-box;transform-origin:center;animation:tf-mascot-blink 4.3s infinite;}
.tf-mascot-badge{filter:drop-shadow(0 0 5px #ff6b2c);}
.tf-mascot-gasp{display:none;}.tf-mascot-flee .tf-mascot-gasp{display:block;}.tf-mascot-flee .tf-mascot-smile{display:none;}
.tf-mascot-flee .tf-mascot-eyes{animation:none;transform:scaleY(1.12);}.tf-mascot-flee .tf-mascot-pupil{transform-box:fill-box;transform-origin:center;transform:scale(.65);}.tf-mascot-flee .tf-mascot-brow{transform:translateY(-8px);}.tf-mascot-flee .tf-mascot-wave{animation:none;}
@keyframes tf-mascot-in{0%{transform:translateX(calc(var(--tf-mascot-dir)*115%));}75%{transform:translateX(calc(var(--tf-mascot-dir)*-3%));}100%{transform:translateX(0);}}
@keyframes tf-mascot-out{to{transform:translateX(calc(var(--tf-mascot-dir)*120%));}}
@keyframes tf-mascot-zip{0%{transform:translate(0,0);}25%{transform:translate(calc(var(--tf-mascot-dir)*-4%),-12px);}100%{transform:translateX(calc(var(--tf-mascot-dir)*125%));}}
@keyframes tf-mascot-breathe{0%,100%{transform:rotate(0deg) translateY(0);}50%{transform:rotate(-1deg) translateY(-3px);}}
@keyframes tf-mascot-wave{0%,100%{transform:rotate(-4deg);}12%,36%,60%{transform:rotate(13deg);}24%,48%{transform:rotate(-10deg);}80%{transform:rotate(0deg);}}
@keyframes tf-mascot-blink{0%,43%,49%,91%,97%,100%{transform:scaleY(1);}46%,94%{transform:scaleY(.08);}}
.tf-mascot-pill::after{content:"";position:absolute;width:7px;height:7px;bottom:-5px;right:24px;background:#111622;border-right:1px solid #ff6b2c66;border-bottom:1px solid #ff6b2c66;transform:rotate(45deg);}
.tf-mascot-left .tf-mascot-pill::after{right:auto;left:24px;}
.tf-mascot-peek .tf-mascot-pill{animation:tf-mascot-pill-in .35s .5s both;}
.tf-mascot-sparks{animation:tf-mascot-spark 2.4s ease-in-out infinite;pointer-events:none;}
.tf-mascot-flee .tf-mascot-sparks{opacity:0;animation:none;}
@keyframes tf-mascot-spark{0%,100%{opacity:.35;transform:translateY(2px);}50%{opacity:1;transform:translateY(-3px);}}
@keyframes tf-mascot-pill-in{from{opacity:0;transform:translateY(5px) scale(.92);}to{opacity:1;transform:translateY(0) scale(1);}}
@media(prefers-reduced-motion:reduce){.tf-mascot-root{display:none!important;}}
`;
