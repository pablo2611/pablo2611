import { header } from './profile-hero.mjs';
import { TECH } from './tech-icons.mjs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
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
const hero=header(false,panel,txt);
const compactHero=header(true,panel,txt);
await writeFile("assets/hero-compact.svg",compactHero);
const heading = title => txt(24,36,title,21,ink,700);
const stats = panel('numbers','Actividad de los últimos doce meses',
  heading('Actividad en GitHub') + txt(416,35,date,14,muted,400,'end') +
  [[calendar.totalContributions,'Contribuciones · 1 año'],[activeDays,'Días activos · 1 año'],[repos.length,'Repositorios propios'],[stars,'Estrellas recibidas']].map(([v,k],i)=>{
    const x=24+206*(i%2), y=i<2?94:181;
    return txt(x,y,v,36,i===0?blue:ink,700)+txt(x,y+24,k,16,muted);
  }).join('')+rect(24,137,392,1,line)+rect(218,60,1,154,line));
// Reveal the existing bars once. Counts, labels and the geometry of each bar stay fixed.
const reveal = (markup,order) => `<g class="reveal" style="animation-delay:${order*40}ms">${markup}</g>`;
const entry = `<style>@media(prefers-reduced-motion:no-preference){
  .reveal{animation:appear .5s ease-out backwards}
  @keyframes appear{from{opacity:.2}to{opacity:1}}
}</style>`;
const colors=['#509aff','#74ddf9','#ad9afa','#78c4c9','#b3c2df'];
const language=panel('langs','Distribución por bytes entre los cinco lenguajes principales',
  entry+heading('Lenguajes') + txt(416,35,'Top 5 por bytes',15,muted,400,'end') +
  top.map(({name,size},i)=>{
    const y=70+i*35, pct=totalBytes?size/totalBytes:0;
    const path=LANGUAGE_ICONS[name];
    return (path?`<path transform="translate(24 ${y-16}) scale(.82)" fill="${colors[i]}" d="${path}"/>` : rect(25,y-13,14,14,colors[i]))+
      txt(56,y,name.length>15?name.slice(0,14)+'…':name,16,ink,600)+
      rect(196,y-10,147,8,line,4)+reveal(rect(196,y-10,147*pct,8,colors[i],4),i*2)+
      txt(416,y,(100*pct).toFixed(1)+'%',16,ink,600,'end');
  }).join(''));
const max=Math.max(1,...recent.map(d=>d.contributionCount));
const activity=panel('month','Contribuciones diarias de los últimos 30 días',
  entry+heading('Últimos 30 días')+txt(24,66,sum30+' contribuciones',17,blue,600)+
  [0,.5,1].map(t=>rect(24,189-t*99,392,1,line)).join('')+
  recent.map(({contributionCount:n},i)=>{
    const h=99*n/max;
    return reveal(rect(25+i*13.1,190-(h||3),9,h||3,n===max?blue:n?'#428aff':'#38516e'),i);
  }).join('')+txt(24,218,recent[0].date,14,muted)+txt(416,218,date,14,muted,400,'end')+
  txt(416,82,'Pico diario · '+Math.max(...recent.map(d=>d.contributionCount)),14,muted,400,'end'));
const skills=panel('stack','Web, automatización e infraestructura',
  entry+heading('Tecnologías')+
  [['Web','React','TypeScript','Three.js'],['Bots e IA','Python','Telegram','n8n'],['Servidores','Linux','Docker','NGINX']].map(([label,...items],i)=>{
    const y=81+i*56;
    return txt(24,y,label,16,muted,600)+items.map((name,j)=>{
      const x=142+j*97;
      return reveal(`<path transform="translate(${x} ${y-18}) scale(.92)" d="${TECH[name]}" fill="${blue}"/>`,i*3+j)+txt(x+11,y+20,name,14,ink,500,'middle');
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
// Keep paths stable across cached profile revisions.
const gridHash = createHash('sha256').update(grid).digest('hex').slice(0, 12);
const mobileHash = createHash('sha256').update(mobile).digest('hex').slice(0, 12);
const readme = await readFile('README.md', 'utf8');
const nextReadme = readme
  .replace(/(assets\/dashboard-(?:stats|languages|activity|skills)\.svg)(?:\?v=[a-f0-9]+)?/g, `$1?v=${gridHash}`)
  .replace(/(?:https:\/\/raw\.githubusercontent\.com\/pablo2611\/pablo2611\/main\/)?assets\/dashboard-grid(?:-[a-f0-9]{12})?\.svg(?:\?v=[a-f0-9]+)?/g, `https://raw.githubusercontent.com/pablo2611/pablo2611/main/assets/dashboard-grid.svg?v=${gridHash}`)
  .replace(/(?:https:\/\/raw\.githubusercontent\.com\/pablo2611\/pablo2611\/main\/)?assets\/dashboard-mobile(?:-[a-f0-9]{12})?\.svg(?:\?v=[a-f0-9]+)?/g, `https://raw.githubusercontent.com/pablo2611/pablo2611/main/assets/dashboard-mobile.svg?v=${mobileHash}`);
if (nextReadme !== readme) await writeFile('README.md', nextReadme);
await mkdir('showcase/public/dashboard',{recursive:true});
for (const [name,markup] of Object.entries({hero,'hero-compact':compactHero,stats,languages:language,activity,skills})) await writeFile(`showcase/public/dashboard/${name}.svg`,markup);
console.log(`Rendered dashboard from GitHub: ${calendar.totalContributions} contributions, ${repos.length} repositories`);
