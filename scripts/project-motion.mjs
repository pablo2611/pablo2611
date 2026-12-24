// Run from the repo root with node scripts/project-motion.mjs.
// Embed each local cover once: external resources are blocked in SVG image mode.
import { readFile, writeFile } from 'node:fs/promises';

const cases = {
  'telurica': {
    title:'Telúrica · Actividad sísmica en Panamá',
    css:`
      .ripple {animation:ripple 7s ease-out infinite}
      @keyframes ripple {
        0%,65%,100% {opacity:0}
        6% {opacity:.94}
        65%,100% {transform:scale(9)}
      }`,
    art:[[119,120,0],[178,126,3.5]].map(([x,y,t])=>`
      <g transform="translate(${x} ${y})" stroke="#92fff4" fill="none">
        ${[0,.7,1.4].map(d=>`<circle class="ripple" r="6" stroke-width="1.5" vector-effect="non-scaling-stroke" style="animation-delay:-${t+d}s"/>`).join('')}
      </g>`).join('')
  },
  'galaxy-explorer-3d': {
    title:'Galaxy Explorer · Sistema solar en 3D',
    css:`
      .orbit {animation:orbit 14s linear infinite}
      .counter {animation:orbit 14s linear infinite reverse}
      .twinkle {animation:twinkle 3.5s ease-in-out infinite alternate}
      @keyframes orbit {to {transform:rotate(360deg)}}
      @keyframes twinkle {to {opacity:.25}}`,
    art:`
      <defs>
        <radialGradient id="star"><stop stop-color="white"/><stop offset=".25" stop-color="#9adeff"/><stop offset="1" stop-color="#398eff" stop-opacity="0"/></radialGradient>
        <mask id="planet"><rect x="-160" y="-160" width="320" height="320" fill="white"/><path d="M-75 0a75 75 0 0 1 150 0Z" fill="black"/></mask>
      </defs>
      ${[[65,65],[29,121],[319,113],[344,48],[104,34]].map(([x,y],i)=>`<circle class="twinkle" style="animation-delay:-${i*.7}s" cx="${x}" cy="${y}" r="3" fill="url(#star)"/>`).join('')}
      <g transform="translate(200 87) rotate(-18)" mask="url(#planet)">
        <ellipse rx="129" ry="32" stroke="#93d6ff" stroke-opacity=".55" fill="none"/>
        <g transform="scale(1 .248)">
          <g class="orbit">
            <g transform="translate(129 0)"><g class="counter"><g transform="scale(1 4.032)">
              <circle r="11" fill="url(#star)"/><circle r="2.7" fill="white"/>
            </g></g>
            </g>
          </g>
        </g>
      </g>`
  },
  'aerion': {
    title:'AERION · Personalización de un auto 3D',
    css:`
      .glint {animation:glint 7s ease-in-out -1.4s infinite}
      .light {animation:light 7s ease-in-out -1.4s infinite}
      @keyframes glint {0%,12%{transform:translateX(-190px)}70%,100%{transform:translateX(460px)}}
      @keyframes light {0%,23%,82%,100%{opacity:0}46%,60%{opacity:.92}}`,
    art:`
      <defs>
        <linearGradient id="polish"><stop stop-color="white" stop-opacity="0"/><stop offset=".6" stop-color="#ffc8ae" stop-opacity=".28"/><stop offset=".62" stop-color="white" stop-opacity=".35"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
        <clipPath id="paint"><path d="M8 8H78L108 55Q201 143 304 71L279 8H317Q390 77 365 120Q291 207 130 152L100 80L83 110Z"/></clipPath>
      </defs>
      <g clip-path="url(#paint)"><g class="glint"><path d="M55 0H139L75 179H-9Z" fill="url(#polish)"/></g></g>
      <g class="light" stroke-linecap="round" fill="none">
        <path d="M167 135Q207 146 253 144M343 105L354 91" stroke="#ffc8a7" stroke-width="6" opacity=".24"/>
        <path d="M164 134Q207 146 253 144M343 105L354 91" stroke="#fff3df" stroke-width="1.6"/>
      </g>`
  },
  'forma-studio': {
    title:'Forma Studio · Arte digital y cine',
    css:`
      .sculpt {animation:turn 14s linear infinite}
      .sculptAlt {animation:turn 14s linear -3.5s infinite reverse}
      @keyframes turn {to {transform:rotate(360deg)}}`,
    art:`
      <g transform="translate(237 99)">
        <g class="sculpt">
          <ellipse rx="118" ry="39" stroke="#683c95" stroke-opacity=".6" fill="none"/>
          <path d="M-65 32Q0 46 65 32" stroke="white" stroke-opacity=".75" fill="none"/>
          <circle cx="-118" r="4" fill="#743bc0"/>
        </g>
        <g class="sculptAlt">
          <ellipse rx="103" ry="57" stroke="#dca5ff" stroke-opacity=".7" fill="none"/>
          <circle cx="103" r="3" fill="#ffbc96"/>
        </g>
      </g>`
  }
};

for(const [id,{title,css,art}] of Object.entries(cases)){
  const cover = await readFile(`assets/${id}.webp`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 392 264" width="392" height="264" role="img">
  <title>${title}</title>
  <style>
    @media(prefers-reduced-motion:no-preference){
      .effects {display:inline}
      ${css.trim()}
    }
  </style>
  <defs>
    <clipPath id="edges"><rect x="9" y="9" width="374" height="246" rx="15"/></clipPath>
    <linearGradient id="fade" x2="0" y2="1">
      <stop offset=".74" stop-color="white"/><stop offset="1" stop-color="black"/>
    </linearGradient>
    <mask id="photo"><rect width="392" height="164" fill="url(#fade)"/></mask>
  </defs>
  <image width="392" height="264" xlink:href="data:image/webp;base64,${cover.toString('base64')}"/>
  <g class="effects" display="none" clip-path="url(#edges)" mask="url(#photo)">${art}
  </g>
</svg>
`;
  await writeFile(`assets/motion-${id}.svg`,svg);
}
