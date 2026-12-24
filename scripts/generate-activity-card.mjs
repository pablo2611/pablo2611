import { readFile, writeFile, readdir, unlink } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, basename, join } from "node:path";

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("Usage: node generate-activity-card.mjs <calendar.json> <output.svg>");
const result = JSON.parse((await readFile(input, "utf8")).replace(/^﻿/, ""));
const calendar = result.data?.user?.contributionsCollection?.contributionCalendar;
if (!calendar?.weeks?.length || !Number.isInteger(calendar.totalContributions)) throw new Error("Invalid GitHub calendar");

const weeks = calendar.weeks;
const days = weeks.flatMap(week => week.contributionDays);
const latest = days.at(-1).date;
const recent = count => days.filter(day => (Date.parse(latest) - Date.parse(day.date)) / 86400000 < count).reduce((sum, day) => sum + day.contributionCount, 0);

const updated = new Intl.DateTimeFormat("es-PA", {day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"America/Panama"}).format(new Date());
const escape = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[char]);

const colors = {NONE:"#1d3047", FIRST_QUARTILE:"#214d91", SECOND_QUARTILE:"#296ee4", THIRD_QUARTILE:"#40abff", FOURTH_QUARTILE:"#87ebff"};
function render(compact) {
  const list=compact?weeks.slice(-26):weeks;
  const width=compact?440:896, x=compact?26:53, step=15;
  const labels = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  const text=(x,y,str,size=15,fill='#b0c3dc',anchor='start') =>
    `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="${anchor}">${str}</text>`;
  let last=-4;
  const cells=list.map(({contributionDays:week},i)=>{
    const left=x+i*step;
    const first=week.find(d=>d.date.endsWith('-01'));
    let tag='';
    if (first && i-last>=3 && left+30<width) {
      tag=text(left,85,labels[Number(first.date.slice(5,7))-1],14);
      last=i;
    }
    return tag+week.map(d=>`<rect x="${left}" y="${97+step*d.weekday}" width="12" height="12" rx="3" fill="${colors[d.contributionLevel]}"/>`).join('');
  }).join('');
  const key=width-165;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="264" viewBox="0 0 ${width} 264" role="img" font-family="Arial,sans-serif">
    <title>Calendario de contribuciones · ${list.length} semanas</title>
    <rect x="1" y="1" width="${width-2}" height="262" rx="18" fill="#0c1829" stroke="#2a405d"/>
${compact?'':'<style>@media(max-width:540px){.calendar{display:none}.recent{display:inline}}</style>'}
    <g class="${compact?'static':'calendar'}"><g font-weight="700">${text(25,35,'Contribuciones',21,'#f3f8ff')}</g>
    ${text(25,58,'Últimas '+list.length+' semanas')}
    ${text(width-25,35,recent(7)+' en 7 días',17,'#76d6ff','end')}
    ${text(width-25,58,recent(30)+' en 30 días',15,'#b0c3dc','end')}
    ${cells}
    ${text(25,235,escape(updated)+' · Panamá',14)}
    ${text(key-9,235,'Menos',14,'#b0c3dc','end')}
    ${Object.values(colors).map((color,i)=>`<rect x="${key+i*17}" y="223" width="13" height="13" rx="3" fill="${color}"/>`).join('')}
    ${text(key+90,235,'Más',14)}
    </g>
${compact?'':`<g class="recent" display="none"><g font-weight="700">${text(44,57,"Últimas 26 semanas",34,"#f3f8ff")}</g>${text(850,57,recent(7)+" en 7 días",31,"#76d6ff","end")}<g transform="translate(44 83) scale(2.08 1.5)">${weeks.slice(-26).map((w,i)=>w.contributionDays.map(d=>`<rect x="${i*15}" y="${15*d.weekday}" width="12" height="12" rx="3" fill="${colors[d.contributionLevel]}"/>`).join("")).join("")}</g></g>`}
  </svg>`;
}
const desktop=render(false), mobile=render(true);

// Nombres según el contenido: GitHub no puede servir una versión vieja en caché.
const dir = dirname(output), stem = basename(output, ".svg");
const hash = markup => createHash("sha256").update(markup).digest("hex").slice(0, 12);
const files = { [stem]: desktop, [`${stem}-mobile`]: mobile };
const names = {};
for (const [name, markup] of Object.entries(files)) {
  await writeFile(join(dir, `${name}.svg`), markup);
  names[name] = `${name}-${hash(markup)}.svg`;
  await writeFile(join(dir, names[name]), markup);
}
for (const file of await readdir(dir)) {
  if (new RegExp(`^${stem}(?:-mobile)?-[a-f0-9]{12}\\.svg$`).test(file) && !Object.values(names).includes(file)) await unlink(join(dir, file));
}
const readme = await readFile("README.md", "utf8");
const next = readme
  .replace(new RegExp(`assets/${stem}-mobile(?:-[a-f0-9]{12})?\\.svg(?:\\?v=\\d+)?`, "g"), `assets/${names[`${stem}-mobile`]}`)
  .replace(new RegExp(`assets/${stem}(?:-[a-f0-9]{12})?\\.svg(?:\\?v=\\d+)?`, "g"), `assets/${names[stem]}`);
if (next !== readme) await writeFile("README.md", next);
console.log(`Rendered activity card: ${calendar.totalContributions} contributions`);
