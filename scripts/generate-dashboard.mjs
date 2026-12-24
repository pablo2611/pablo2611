import { TECH } from './tech-icons.mjs';
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { LANGUAGE_ICONS } from './language-icons.mjs';

const source = JSON.parse((await readFile(process.argv[2] || 'dashboard-data.json', 'utf8')).replace(/^\uFEFF/, ''));
const user = source.data?.user;
if (!user?.contributionsCollection?.contributionCalendar || !user.repositories?.nodes) throw new Error('Missing GitHub data');
const calendar = user.contributionsCollection.contributionCalendar;
const days = calendar.weeks.flatMap(w => w.contributionDays);
const recent = days.slice(-30);
const repos = user.repositories.nodes;
const languages = new Map();
for (const repo of repos) for (const {size,node} of repo.languages.edges) {
  const previous = languages.get(node.name) || { ...node, size: 0 };
  previous.size += size;
  languages.set(node.name, previous);
}
const top = [...languages.values()].sort((a,b) => b.size-a.size).slice(0,5);
const totalBytes = top.reduce((sum,lang) => sum+lang.size,0);
const sum30 = recent.reduce((sum,day) => sum+day.contributionCount,0);
const activeDays = days.filter(day => day.contributionCount>0).length;
const date = days.at(-1).date;
const stars = repos.reduce((n,r)=>n+r.stargazerCount,0);
const ink = '#f3f8ff', blue = '#76d6ff', muted = '#b0c3dc', line = '#243953';
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const txt = (x,y,s,size=16,fill=ink,weight=400,anchor='start') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`;
const rect = (x,y,w,h,fill,r=3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
function panel(id, title, body, w=440, h=240) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" font-family="Arial, sans-serif">
<title>${esc(title)}</title>
<defs><linearGradient id="${id}" x2="1" y2="1"><stop stop-color="#101f35"/><stop offset="1" stop-color="#09121f"/></linearGradient></defs>
<rect x=".75" y=".75" width="${w-1.5}" height="${h-1.5}" rx="19" fill="url(#${id})" stroke="#2a405d" stroke-width="1.5"/>
${body}</svg>`;
}
function header(small) {
  const w=small?440:880, h=small?216:252;
  const ribbon = Array.from({length:42},(_,i)=>
    `<path d="M385 ${190+i*2} C530 ${212+i*2} 548 ${-48+i*7} 672 ${83+i*2} S824 ${208-i*6} 910 ${12+i*2}" />`).join('');
  return panel('cover','Pablo Sánchez · Estudiante de Ingeniería de Software en Panamá',`
    <defs>
      <linearGradient id="wave"><stop stop-color="#388aff" stop-opacity="0"/><stop offset=".38" stop-color="#226dff"/><stop offset=".75" stop-color="#85eaff"/><stop offset="1" stop-color="#2360fd"/></linearGradient>
      <clipPath id="frame"><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="19"/></clipPath>
    </defs>
    <style>@media(max-width:540px){.intro{display:none}.compact{display:inline}.coverWave{transform:translateX(179px)}}@media(prefers-reduced-motion:no-preference){.signal{animation:signal 7s ease-in-out infinite alternate}@keyframes signal{to{opacity:.54}}}</style>
    <g clip-path="url(#frame)"><g class="${small?'static':'coverWave'}" transform="${small?'translate(36 131) scale(.47)':'translate(0 0)'}">
      <g stroke="url(#wave)" fill="none" stroke-width="1.45" class="signal">${ribbon}</g>
    </g></g>
${small?'':'<g class="compact" display="none" font-weight="700"><text x="40" y="118" fill="#f3f8ff" font-size="80">Pablo Sánchez</text><text x="43" y="181" fill="#bfeaff" font-size="36">Ingeniería de Software · UTP</text></g>'}
    <g class="${small?'static':'intro'}" transform="translate(${small?24:42} ${small?26:42})">
      <path d="M0 16L8 0H14L6 16ZM11 16L19 0H25L17 16Z" fill="#55bcff"/>
      <text x="37" y="14" fill="${blue}" font-size="14" font-weight="700" letter-spacing="2">PABLO2611</text>
      <text y="${small?73:89}" font-weight="700" letter-spacing="-2" font-size="${small?48:63}" fill="${ink}">Pablo Sánchez</text>
      ${txt(1,small?107:131,'Estudiante de Ingeniería de Software',small?20:23)}
      ${txt(1,small?140:166,'UTP   ·   Panamá',17,muted)}
    </g>`,w,h);
}
const hero=header(false);
await writeFile('assets/hero-compact.svg',header(true));
const heading = title => txt(24,36,title,21,ink,700);
const stats = panel('numbers','Actividad de los últimos doce meses',
  heading('Actividad en GitHub') + txt(416,35,date,14,muted,400,'end') +
  [[calendar.totalContributions,'Contribuciones · 1 año'],[activeDays,'Días activos · 1 año'],[repos.length,'Repositorios propios'],[stars,'Estrellas recibidas']].map(([v,k],i)=>{
    const x=24+206*(i%2), y=i<2?94:181;
    return txt(x,y,v,36,i===0?blue:ink,700)+txt(x,y+24,k,16,muted);
  }).join('')+rect(24,137,392,1,line)+rect(218,60,1,154,line));
const colors=['#509aff','#74ddf9','#ad9afa','#78c4c9','#b3c2df'];
const language=panel('langs','Distribución por bytes entre los cinco lenguajes principales',
  heading('Lenguajes') + txt(416,35,'Top 5 por bytes',15,muted,400,'end') +
  top.map(({name,size},i)=>{
    const y=70+i*35, pct=totalBytes?size/totalBytes:0;
    const path=LANGUAGE_ICONS[name];
    return (path?`<path transform="translate(24 ${y-16}) scale(.82)" fill="${colors[i]}" d="${path}"/>` : rect(25,y-13,14,14,colors[i]))+
      txt(56,y,name.length>15?name.slice(0,14)+'…':name,16,ink,600)+
      rect(196,y-10,147,8,line,4)+rect(196,y-10,147*pct,8,colors[i],4)+
      txt(416,y,(100*pct).toFixed(1)+'%',16,ink,600,'end');
  }).join(''));
const max=Math.max(1,...recent.map(d=>d.contributionCount));
const activity=panel('month','Contribuciones diarias de los últimos 30 días',
  heading('Últimos 30 días')+txt(24,66,sum30+' contribuciones',17,blue,600)+
  [0,.5,1].map(t=>rect(24,189-t*99,392,1,line)).join('')+
  recent.map(({contributionCount:n},i)=>{
    const h=99*n/max;
    return rect(25+i*13.1,190-(h||3),9,h||3,n===max?blue:n?'#428aff':'#38516e');
  }).join('')+txt(24,218,recent[0].date,14,muted)+txt(416,218,date,14,muted,400,'end')+
  txt(416,82,'Pico diario · '+Math.max(...recent.map(d=>d.contributionCount)),14,muted,400,'end'));
const skills=panel('stack','Web, automatización e infraestructura',
  heading('Tecnologías')+
  [['Web','React','TypeScript','Three.js'],['Bots e IA','Python','Telegram','n8n'],['Servidores','Linux','Docker','NGINX']].map(([label,...items],i)=>{
    const y=81+i*56;
    return txt(24,y,label,16,muted,600)+items.map((name,j)=>{
      const x=142+j*97;
      return `<path transform="translate(${x} ${y-18}) scale(.92)" d="${TECH[name]}" fill="${blue}"/>`+txt(x+11,y+20,name,14,ink,500,'middle');
    }).join('');
  }).join(''));
await mkdir('assets',{recursive:true});
for (const [name,markup] of Object.entries({hero,stats,languages:language,activity,skills})) await writeFile(`assets/dashboard-${name}.svg`,markup);
const tiles = [stats,language,activity,skills];
const tileAt = (markup,x,y) => markup.replace('<svg ',`<svg x="${x}" y="${y}" `);
const grid = `<svg xmlns="http://www.w3.org/2000/svg" width="896" height="496" viewBox="0 0 896 496" role="img"><title>Dashboard de Pablo Sánchez: actividad, lenguajes y especialidades</title>${tiles.map((tile,i)=>tileAt(tile,(i%2)*456,Math.floor(i/2)*256)).join('')}</svg>`;
const mobile = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="1008" viewBox="0 0 440 1008" role="img"><title>Dashboard de Pablo Sánchez en formato móvil</title>${tiles.map((tile,i)=>tileAt(tile,0,i*256)).join('')}</svg>`;
await writeFile('assets/dashboard-grid.svg',grid);
await writeFile('assets/dashboard-mobile.svg',mobile);
// A content-addressed filename prevents GitHub and browser caches from serving an older card.
const gridHash = createHash('sha256').update(grid).digest('hex').slice(0, 12);
const mobileHash = createHash('sha256').update(mobile).digest('hex').slice(0, 12);
await writeFile(`assets/dashboard-grid-${gridHash}.svg`, grid);
await writeFile(`assets/dashboard-mobile-${mobileHash}.svg`, mobile);
for (const file of await readdir('assets')) if (/^dashboard-(grid|mobile)-[a-f0-9]{12}\.svg$/.test(file) && ![`dashboard-grid-${gridHash}.svg`,`dashboard-mobile-${mobileHash}.svg`].includes(file)) await unlink(`assets/${file}`);
const readme = await readFile('README.md', 'utf8');
const nextReadme = readme
  .replace(/(assets\/dashboard-(?:stats|languages|activity|skills)\.svg)(?:\?v=[a-f0-9]+)?/g, `$1?v=${gridHash}`)
  .replace(/(?:https:\/\/raw\.githubusercontent\.com\/pablo2611\/pablo2611\/main\/)?assets\/dashboard-grid(?:-[a-f0-9]{12})?\.svg(?:\?v=\d+)?/g, `https://raw.githubusercontent.com/pablo2611/pablo2611/main/assets/dashboard-grid-${gridHash}.svg`)
  .replace(/(?:https:\/\/raw\.githubusercontent\.com\/pablo2611\/pablo2611\/main\/)?assets\/dashboard-mobile(?:-[a-f0-9]{12})?\.svg(?:\?v=\d+)?/g, `https://raw.githubusercontent.com/pablo2611/pablo2611/main/assets/dashboard-mobile-${mobileHash}.svg`);
if (nextReadme !== readme) await writeFile('README.md', nextReadme);
await mkdir('showcase/public/dashboard',{recursive:true});
for (const [name,markup] of Object.entries({hero,'hero-compact':header(true),stats,languages:language,activity,skills})) await writeFile(`showcase/public/dashboard/${name}.svg`,markup);
console.log(`Rendered dashboard from GitHub: ${calendar.totalContributions} contributions, ${repos.length} repositories`);
