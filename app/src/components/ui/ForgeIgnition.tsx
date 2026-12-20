"use client";

import { useEffect, useId, useState } from "react";

const STORAGE_KEY = "tf_ignition_seen_v3";

export function ForgeIgnition() {
  const uid = useId();
  // Start in "active" on first paint/SSR so the splash appears FIRST with zero workspace flash.
  const [stage, setStage] = useState<"active" | "fade" | "done">("active");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      seen = false;
    }

    if (reduced || seen) {
      const skipId = window.setTimeout(() => setStage("done"), 0);
      return () => window.clearTimeout(skipId);
    }

    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in private browsing modes.
    }

    const fadeId = window.setTimeout(() => setStage("fade"), 3600);
    const doneId = window.setTimeout(() => setStage("done"), 4050);

    return () => {
      window.clearTimeout(fadeId);
      window.clearTimeout(doneId);
    };
  }, []);

  if (stage === "done") return null;
  const paint = (name: string) => `url(#${uid}-${name})`;

  return (
    <div
      role="status"
      aria-label="TrendForge Studio launching"
      onClick={() => setStage("done")}
      className={`tf-ignition-overlay ${stage === "fade" ? "tf-ignition-fade" : ""}`}
    >
      <style>{css}</style>
      <div className="tf-ignition-card">
        <div className="tf-ignition-hero">
          {/* Full-body sitting mascot perched on top of the logo box, waving */}
          <svg
            className="tf-ign-mascot"
            viewBox="-16 0 252 235"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${uid}-skin`} x1="65" y1="35" x2="155" y2="140" gradientUnits="userSpaceOnUse">
                <stop stopColor="#fff1cf" />
                <stop offset=".55" stopColor="#ffc48e" />
                <stop offset="1" stopColor="#e98159" />
              </linearGradient>
              <linearGradient id={`${uid}-hair`} x1="110" y1="6" x2="115" y2="85" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ffe38a" />
                <stop offset=".45" stopColor="#ff8a35" />
                <stop offset="1" stopColor="#f43f5e" />
              </linearGradient>
              <linearGradient id={`${uid}-hood`} x1="70" y1="115" x2="155" y2="195" gradientUnits="userSpaceOnUse">
                <stop stopColor="#414c62" />
                <stop offset=".5" stopColor="#222a3b" />
                <stop offset="1" stopColor="#0f1420" />
              </linearGradient>
              <linearGradient id={`${uid}-pants`} x1="80" y1="168" x2="145" y2="215" gradientUnits="userSpaceOnUse">
                <stop stopColor="#1e2638" />
                <stop offset="1" stopColor="#0c101a" />
              </linearGradient>
              <linearGradient id={`${uid}-flameCore`} x1="110" y1="14" x2="110" y2="62" gradientUnits="userSpaceOnUse">
                <stop stopColor="#fff9d8" />
                <stop offset="1" stopColor="#ffb43f" />
              </linearGradient>
              <radialGradient id={`${uid}-iris`}>
                <stop stopColor="#a65b39" />
                <stop offset="1" stopColor="#38232e" />
              </radialGradient>
              <radialGradient id={`${uid}-blush`}>
                <stop stopColor="#f43f5e" stopOpacity=".65" />
                <stop offset="1" stopColor="#f43f5e" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Sparkles */}
            <g className="tf-ign-sparks" strokeLinecap="round">
              <path d="M36 46 v10 M31 51 h10" stroke="#ffb46e" strokeWidth="2.4" />
              <path d="M184 36 v8 M180 40 h8" stroke="#67e8f9" strokeWidth="2.2" />
              <circle cx="52" cy="26" r="2.4" fill="#ff6b2c" />
              <circle cx="174" cy="20" r="2" fill="#ffd9a0" />
            </g>

            {/* Subtle seat shadow on logo top */}
            <ellipse cx="110" cy="196" rx="42" ry="7" fill="#000" opacity=".45" />

            <g strokeLinejoin="round" strokeLinecap="round">
              {/* Sitting legs dangling over the logo edge */}
              <g className="tf-ign-leg-l">
                <path d="M84 176 Q76 196 81 214" stroke="#0c101a" strokeWidth="20" />
                <path d="M84 176 Q76 196 81 214" stroke={paint("pants")} strokeWidth="15" />
                {/* Left sneaker */}
                <path d="M68 214 Q74 206 90 210 Q95 215 92 222 L69 222 Q64 220 68 214Z" fill="#ff6b2c" stroke="#111622" strokeWidth="2.6" />
                <path d="M68 221 H92" stroke="#fff7ed" strokeWidth="3.2" />
              </g>
              <g className="tf-ign-leg-r">
                <path d="M134 176 Q142 196 137 214" stroke="#0c101a" strokeWidth="20" />
                <path d="M134 176 Q142 196 137 214" stroke={paint("pants")} strokeWidth="15" />
                {/* Right sneaker */}
                <path d="M126 210 Q142 206 148 214 Q152 220 147 222 L124 222 Q121 215 126 210Z" fill="#ff6b2c" stroke="#111622" strokeWidth="2.6" />
                <path d="M124 221 H148" stroke="#fff7ed" strokeWidth="3.2" />
              </g>

              {/* Seated hips / hoodie bottom */}
              <path d="M74 166 Q72 192 94 194 H126 Q148 192 146 166 Z" fill={paint("pants")} stroke="#0c101a" strokeWidth="3" />

              {/* Upper body / hoodie */}
              <g className="tf-ign-body">
                {/* Right arm waving happily */}
                <g className="tf-ign-wave">
                  <path d="M142 134 Q168 128 179 102 L187 84" stroke="#101522" strokeWidth="22" />
                  <path d="M142 134 Q168 128 179 102 L187 84" stroke={paint("hood")} strokeWidth="17" />
                  <path d="M180 98 L188 81" stroke="#59647a" strokeWidth="16" />
                  {/* Waving open hand */}
                  <path d="M178 82 C173 74 173 65 178 62 Q182 60 184 69 L186 55 Q188 50 192 51 Q196 52 195 60 L195 68 L200 56 Q203 52 206 54 Q209 56 206 63 L201 75 Q208 70 211 74 Q214 78 208 83 L197 91 Q186 94 178 82Z" fill={paint("skin")} stroke="#a85b46" strokeWidth="2.4" />
                  <path d="M172 48 Q166 56 168 65 M212 52 Q218 59 216 68" stroke="#ff9b61" strokeWidth="2.2" opacity=".8" />
                </g>

                {/* Hoodie torso */}
                <path d="M84 124 C70 128 67 148 70 176 H150 C153 148 150 128 136 124 Z" fill={paint("hood")} stroke="#111622" strokeWidth="3.5" />
                <path d="M110 144 V176" stroke="#080c14" strokeWidth="2.2" />
                <path d="M98 112 L97 128 Q110 140 123 128 L122 112" fill={paint("skin")} stroke="#a85b46" strokeWidth="2.5" />
                {/* Hoodie collar + drawstrings */}
                <path d="M86 123 Q74 130 86 141 L110 149 L134 141 Q146 130 134 123 L123 131 Q110 140 97 131 Z" fill="#151b29" stroke="#4a5366" strokeWidth="2.5" />
                <path d="M99 144 L95 164 M121 144 L125 164" stroke="#9ca5b4" strokeWidth="2.5" />
                <path d="M95 161 v5 M125 161 v5" stroke="#ff6b2c" strokeWidth="3.5" />
                {/* Chest flame badge */}
                <rect x="124" y="148" width="18" height="20" rx="6" fill="#101521" stroke="#ff6b2c" strokeOpacity=".55" />
                <path d="M131 151 C127 157 128 163 133 164 C139 164 140 157 135 154 L135 158 Q132 157 131 151Z" fill="#ff6b2c" />

                {/* Left arm resting on the logo edge for balance */}
                <path d="M78 134 Q56 146 62 174 L68 188" stroke="#101522" strokeWidth="21" />
                <path d="M78 134 Q56 146 62 174 L68 188" stroke={paint("hood")} strokeWidth="16" />
                <ellipse cx="69" cy="191" rx="9" ry="7" fill={paint("skin")} stroke="#a85b46" strokeWidth="2.4" />

                {/* Head */}
                <g className="tf-ign-head">
                  {/* Ears */}
                  <path d="M68 74 Q54 68 56 85 Q58 99 71 96 M152 74 Q166 68 164 85 Q162 99 149 96" fill={paint("skin")} stroke="#a85b46" strokeWidth="2.6" />
                  {/* Face */}
                  <path d="M67 60 C74 42 93 38 110 39 C134 39 152 55 153 84 C153 109 136 126 110 127 C84 127 66 111 65 88 Q65 72 67 60Z" fill={paint("skin")} stroke="#a85b46" strokeWidth="3" />
                  {/* Flame hair */}
                  <g className="tf-ign-hair">
                    <path d="M68 67 Q63 48 80 39 Q76 26 89 20 Q88 35 101 31 Q113 23 111 10 Q132 16 130 33 Q141 31 145 22 Q160 40 151 62 Q139 55 129 58 Q112 69 98 55 Q84 65 68 67Z" fill={paint("hair")} stroke="#b94d35" strokeWidth="2.6" />
                    <path d="M101 44 Q116 35 116 21 Q128 36 120 47 Q112 54 101 44Z" fill={paint("flameCore")} opacity=".95" />
                  </g>
                  {/* Eyebrows */}
                  <path d="M79 73 Q88 67 97 72 M123 72 Q132 67 141 73" stroke="#713c35" strokeWidth="3.8" />
                  {/* Eyes */}
                  <g className="tf-ign-eyes">
                    <ellipse cx="89" cy="87" rx="13" ry="15.5" fill="#fff8e9" stroke="#9e5b49" strokeWidth="1.8" />
                    <ellipse cx="90" cy="88" rx="8.5" ry="11" fill={paint("iris")} />
                    <ellipse cx="90" cy="88" rx="5.2" ry="7.8" fill="#1a1724" />
                    <circle cx="87" cy="83.5" r="3.2" fill="#fff" />
                    <circle cx="93" cy="92.5" r="1.6" fill="#ffd4a0" />

                    <ellipse cx="131" cy="87" rx="13" ry="15.5" fill="#fff8e9" stroke="#9e5b49" strokeWidth="1.8" />
                    <ellipse cx="130" cy="88" rx="8.5" ry="11" fill={paint("iris")} />
                    <ellipse cx="130" cy="88" rx="5.2" ry="7.8" fill="#1a1724" />
                    <circle cx="127" cy="83.5" r="3.2" fill="#fff" />
                    <circle cx="133" cy="92.5" r="1.6" fill="#ffd4a0" />
                  </g>
                  {/* Blush & nose & happy smile */}
                  <ellipse cx="75" cy="103" rx="11" ry="7" fill={paint("blush")} />
                  <ellipse cx="145" cy="103" rx="11" ry="7" fill={paint("blush")} />
                  <path d="M107 94 Q103 99 110 100" stroke="#ce825d" strokeWidth="2.2" />
                  <path d="M99 106 Q110 111 121 106 Q118 119 110 118 Q102 118 99 106Z" fill="#65313a" />
                  <path d="M104 108 Q110 110 116 108" stroke="#fff1d6" strokeWidth="2.8" />
                  <path d="M106 116 Q110 113 114 116" stroke="#f87d91" strokeWidth="2.8" />
                </g>
              </g>
            </g>
          </svg>

          {/* Glowing TrendForge Logo Seat */}
          <div className="tf-ignition-ring">
            <div className="tf-ignition-badge">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 2.5C8.2 7.2 6.5 10.1 6.5 13.6C6.5 16.9 9 19.5 12 19.5C15 19.5 17.5 16.9 17.5 13.6C17.5 11.4 16.4 9.3 14.8 7.5C14.7 9.4 13.8 10.6 12.6 11.2C13.3 8.9 13.1 5.6 12 2.5Z"
                  fill="#fff7ed"
                />
              </svg>
            </div>
          </div>
        </div>

        <div className="tf-ignition-title">TrendForge Studio</div>
        <div className="tf-ignition-sub">BURN THE CHAT · MONID + OPENUI</div>
        <div className="tf-ignition-track" aria-hidden="true">
          <div className="tf-ignition-bar" />
        </div>
        <div className="tf-ignition-hint">Initializing live workspace…</div>
      </div>
    </div>
  );
}

const css = `
.tf-ignition-overlay{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:radial-gradient(circle at 50% 42%,rgba(255,107,44,0.18),rgba(7,9,15,0.985) 58%);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);transition:opacity .45s cubic-bezier(.22,1,.36,1),transform .45s cubic-bezier(.22,1,.36,1);animation:tf-ign-autofade .45s cubic-bezier(.22,1,.36,1) 3.65s forwards;cursor:pointer;}
.tf-ignition-fade{opacity:0;transform:scale(1.03);pointer-events:none;}
.tf-ignition-card{display:grid;justify-items:center;gap:10px;animation:tf-ign-in .45s cubic-bezier(.22,1,.36,1) both;}
.tf-ignition-hero{display:flex;flex-direction:column;align-items:center;position:relative;}
.tf-ign-mascot{width:146px;height:auto;margin-bottom:-24px;position:relative;z-index:2;overflow:visible;filter:drop-shadow(0 8px 16px rgba(0,0,0,0.55));}
.tf-ign-body{transform-origin:110px 175px;animation:tf-ign-breathe 2.4s ease-in-out infinite;}
.tf-ign-head{transform-origin:110px 112px;animation:tf-ign-head 2.8s ease-in-out infinite;}
.tf-ign-hair{transform-origin:110px 48px;animation:tf-ign-flame 1.4s ease-in-out infinite;}
.tf-ign-wave{transform-origin:144px 134px;animation:tf-ign-wave 1.1s ease-in-out infinite;}
.tf-ign-eyes{transform-box:fill-box;transform-origin:center;animation:tf-ign-blink 3.4s infinite;}
.tf-ign-leg-l{transform-origin:84px 176px;animation:tf-ign-kick-l 1.8s ease-in-out infinite;}
.tf-ign-leg-r{transform-origin:134px 176px;animation:tf-ign-kick-r 1.8s ease-in-out infinite;}
.tf-ign-sparks{animation:tf-ign-spark 1.8s ease-in-out infinite;}
.tf-ignition-ring{padding:7px;border-radius:24px;background:linear-gradient(135deg,rgba(255,107,44,0.42),rgba(244,63,94,0.25));box-shadow:0 0 54px rgba(255,107,44,0.45);position:relative;z-index:1;}
.tf-ignition-badge{width:76px;height:68px;border-radius:18px;display:grid;place-items:center;background:linear-gradient(135deg,#ff6b2c,#f43f5e);animation:tf-ign-pulse 1.2s ease-in-out infinite alternate;}
.tf-ignition-title{font-size:1.55rem;font-weight:800;letter-spacing:-0.03em;color:#f8fafc;line-height:1.1;margin-top:4px;}
.tf-ignition-sub{font-size:0.72rem;font-weight:700;letter-spacing:0.2em;color:#ffb489;opacity:0.95;}
.tf-ignition-track{width:220px;height:3.5px;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden;margin-top:6px;}
.tf-ignition-bar{height:100%;width:100%;border-radius:999px;background:linear-gradient(90deg,#ff6b2c,#f43f5e,#38bdf8);transform-origin:left center;animation:tf-ign-sweep 3.6s cubic-bezier(.22,1,.36,1) forwards;}
.tf-ignition-hint{font-size:0.72rem;color:#94a3b8;letter-spacing:0.04em;margin-top:2px;}
@keyframes tf-ign-autofade{0%{opacity:1;transform:scale(1);visibility:visible;pointer-events:auto;}99%{opacity:0;transform:scale(1.03);visibility:visible;pointer-events:none;}100%{opacity:0;transform:scale(1.03);visibility:hidden;pointer-events:none;}}
@keyframes tf-ign-in{from{opacity:0;transform:translateY(8px) scale(.96);}to{opacity:1;transform:translateY(0) scale(1);}}
@keyframes tf-ign-pulse{from{transform:scale(1);}to{transform:scale(1.04);}}
@keyframes tf-ign-sweep{from{transform:scaleX(.05);}to{transform:scaleX(1);}}
@keyframes tf-ign-breathe{0%,100%{transform:translateY(0);}50%{transform:translateY(-2.5px);}}
@keyframes tf-ign-head{0%,100%{transform:rotate(-2deg);}50%{transform:rotate(4deg);}}
@keyframes tf-ign-flame{0%,100%{transform:scale(1);}50%{transform:scale(1.05,1.09);}}
@keyframes tf-ign-wave{0%,100%{transform:rotate(-10deg);}50%{transform:rotate(14deg);}}
@keyframes tf-ign-blink{0%,44%,50%,92%,98%,100%{transform:scaleY(1);}47%,95%{transform:scaleY(.08);}}
@keyframes tf-ign-kick-l{0%,100%{transform:rotate(0deg);}50%{transform:rotate(7deg);}}
@keyframes tf-ign-kick-r{0%,100%{transform:rotate(0deg);}50%{transform:rotate(-7deg);}}
@keyframes tf-ign-spark{0%,100%{opacity:.4;transform:translateY(1px);}50%{opacity:1;transform:translateY(-3px);}}
`;
