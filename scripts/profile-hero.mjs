// The first frame is also the static artwork. Never depend on script execution inside GitHub images.
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
const ease = 'cubic-bezier(.77,0,.175,1)';

function processor(){
  // Draw each lane in its own translated coordinate system, so the packet
  // travels in exactly the same direction as the etched conductor.
  const lanes = [-1,1].flatMap(sx => [-1,1].map(sy =>
    `<g transform="scale(${sx} ${sy})">
      ${repeat(4,i=>`<g transform="translate(${i*12-18} ${9-i*6})">
        <path d="M40 20l${104+i*8} ${52+i*4}h120" fill="none" stroke="#307acc" stroke-opacity=".5"/>
        <circle cx="${144+i*8}" cy="${72+i*4}" r="2.1" fill="#76cfff"/>
        <g class="transit" style="animation-delay:-${(i+1)*1.4+sx*.45+sy*.75}s">
          <path d="M43 21.5l24 12" stroke="url(#pulse)" stroke-width="2.2"/>
          <circle cx="67" cy="33.5" r="1.7" fill="#d3fcff"/>
        </g>
      </g>`)}
    </g>`
  )).join('');
  const slab = (y,face,css='') => `<g transform="translate(0 ${y})"><g class="${css}">
    <path d="M-76 0V11L0 49 76 11V0Z" fill="url(#side)" stroke="#437dff" stroke-width="1"/>
    <path d="M-76 0L0 -38 76 0 0 38Z" fill="${face}" stroke="#84dcff" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M-76 6L0 44 76 6" fill="none" stroke="#8fefff" stroke-width="1" opacity=".6"/>
    ${css==='lid'?`<path d="M-64 0L0 -32 64 0 0 32Z" fill="none" stroke="#aff5ff" opacity=".6"/>
      <g transform="matrix(1 .5 -1 .5 0 0)" stroke="white" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M-13 -10L-23 0 -13 10M5 -16L-5 16M13 -10L23 0 13 10"/>
      </g>`:''}
  </g></g>`;
  return `<g transform="translate(0 28)">
    <ellipse rx="252" ry="162" fill="url(#aura)"/>
    <path d="M-147 0L0 -73.5 147 0 0 73.5Z" stroke="#589de4" stroke-opacity=".5" fill="none" stroke-dasharray="2 6"/>
    ${lanes}
    <path d="M-98 0L0 -49 98 0 0 49Z" fill="#0d244a" stroke="#4377d7"/>
    ${slab(0,'#0b356f')}
    <path d="M-68 0V-64L0 -98 68 -64V0L0 34Z" fill="url(#beam)"/>
    ${slab(-20,'#1554a9','bus')}
    ${slab(-41,'#1973ef','cache')}
    ${slab(-63,'url(#glass)','lid')}
    ${repeat(14,i=>`<g transform="translate(${(i%2?1:-1)*(83+(i*37)%107)} ${(i*29)%94-78})">
      <circle r="${i%3+1}" fill="#73dbff" opacity=".6" class="bit" style="animation-delay:-${i*.7}s"/>
    </g>`)}
  </g>`;
}

export function header(small, panel, txt) {
  const w=small?440:880, h=small?216:252;
  return panel('cover','Pablo Sánchez · Desarrollador full stack en Panamá',`
    <defs>
      <radialGradient id="aura"><stop stop-color="#1065ff" stop-opacity=".58"/><stop offset="1" stop-color="#1065ff" stop-opacity="0"/></radialGradient>
      <linearGradient id="glass" x2=".7" y2="1"><stop stop-color="#adffff"/><stop offset=".42" stop-color="#399aff"/><stop offset="1" stop-color="#184ef4"/></linearGradient>
      <linearGradient id="beam" x2="0" y2="1"><stop stop-color="#409bff" stop-opacity="0"/><stop offset="1" stop-color="#68f2ff" stop-opacity=".63"/></linearGradient>
      <linearGradient id="side"><stop stop-color="#1468b2"/><stop offset=".49" stop-color="#4399ff"/><stop offset=".5" stop-color="#153eaa"/><stop offset="1" stop-color="#0e2967"/></linearGradient>
      <linearGradient id="pulse"><stop stop-color="#2994ff" stop-opacity="0"/><stop offset="1" stop-color="#90ffff"/></linearGradient>
      <pattern id="mesh" width="48" height="24" patternUnits="userSpaceOnUse"><path d="M0 0L48 24M0 24L48 0" stroke="#6192cc" opacity=".16" stroke-width=".8"/></pattern>
      <clipPath id="frame"><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="19"/></clipPath>
      <linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".3" stop-color="white"/></linearGradient>
      <mask id="edge"><rect x="-267" y="-180" width="540" height="360" fill="url(#fade)"/></mask>
    </defs>
    <style>
      @media(max-width:540px){.intro{display:none}.compact{display:inline}.scene{transform:translate(740px,136px) scale(.81)}}
      @media(prefers-reduced-motion:no-preference){
        .lid,.cache,.bus{animation:lift 7s ${ease} infinite}
        .cache{animation-name:middle}.bus{animation-name:bottom}
        .transit{animation:transit 3.5s linear infinite}
        .bit{animation:rise 7s linear infinite}
        @keyframes lift{0%,100%{transform:translateY(28px)}50%{transform:translateY(-9px)}}
        @keyframes middle{0%,100%{transform:translateY(19px)}50%{transform:translateY(-6px)}}
        @keyframes bottom{0%,100%{transform:translateY(9px)}50%{transform:translateY(-3px)}}
        @keyframes transit{0%,100%{opacity:0}20%,76%{opacity:1}100%{transform:translate(77px,38.5px)}}
        @keyframes rise{0%,100%{opacity:0}45%{opacity:.86}100%{transform:translateY(-56px)}}
      }
    </style>
    <g clip-path="url(#frame)"><g class="${small?'mini':'scene'}" transform="${small?'translate(385 108) scale(.49)':'translate(667 137)'}">
      <g mask="url(#edge)"><rect x="-267" y="-180" width="540" height="360" fill="url(#mesh)"/>${processor()}</g>
    </g></g>
    ${small?'':'<g class="compact" display="none" font-weight="700"><text x="40" y="116" fill="#f3f8ff" font-size="72">Pablo Sánchez</text><text x="43" y="181" fill="#bfeaff" font-size="38">Desarrollador full stack</text></g>'}
    <g class="${small?'static':'intro'}" transform="translate(${small?22:42} ${small?26:42})">
      <path d="M0 16L8 0H14L6 16ZM11 16L19 0H25L17 16Z" fill="#55bcff"/>
      <text x="37" y="14" fill="#76d6ff" font-size="14" font-weight="700" letter-spacing="2">PABLO2611</text>
      <text y="${small?73:89}" font-weight="700" letter-spacing="-2" font-size="${small?39:63}" fill="#f3f8ff">Pablo Sánchez</text>
      ${txt(1,small?107:131,'Desarrollador full stack',small?20:23)}
      ${txt(1,small?140:166,'UTP   ·   Panamá',17,'#b0c3dc')}
    </g>`,w,h).replace(/[ \t]+$/gm,'');
}
