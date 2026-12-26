// Ajoute une proposition validée à liste-commune.json. Le texte de la proposition vient
// d'inconnus : il est lu comme de simples données, jamais passé à un shell.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const ev = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const essai = process.env.ESSAI === '1';
const run = (c, a) => essai ? console.log('>', c, a.join(' ')) : execFileSync(c, a, { stdio: 'inherit' });
const num = String(ev.issue.number), depot = ev.repository.full_name;
const dire = t => run('gh', ['issue', 'comment', num, '--repo', depot, '--body', t]);
const fermer = raison => run('gh', ['issue', 'close', num, '--repo', depot, '--reason', raison]);
const rep = ev.comment.body.trim().toLowerCase().replace(/[.! ]+$/, '');
if (/^(non|refus[ée]?)$/.test(rep)) { fermer('not planned'); process.exit(0); }
if (!/^(ok|oui|accept[ée]?|d'accord)$/.test(rep)) { console.log('Commentaire ordinaire, rien à faire.'); process.exit(0); }

const champ = n => { const m = new RegExp('^' + n + ' ?:[ \\t]*(.*)$', 'mi').exec((ev.issue.body || '').replace(/\r/g, '')); return m ? m[1].normalize('NFC').replace(/\s+/g, ' ').trim() : ''; };
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`']/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
const ok = (s, max) => s.length <= max && /^[\p{L}\p{M}\p{N} .,'’()×\/-]*$/u.test(s);
const stop = t => { dire('⚠️ ' + t + '\n\nCorrigez le texte de la proposition (bouton « Edit »), puis répondez de nouveau **ok**.'); process.exit(0); };

const F = 'liste-commune.json', L = JSON.parse(fs.readFileSync(F, 'utf8'));
const app = fs.readFileSync('index.html', 'utf8'), bloc = /const ESPECES_DEFAUT = \[([\s\S]*?)\n\];/.exec(app)?.[1] || '';
const base = [...bloc.matchAll(/\{nom:'((?:\\'|[^'])*)',\s*latin:(?:'((?:\\'|[^'])*)'|"([^"]*)")/g)].map(m => ({ nom: m[1].replace(/\\'/g, "'"), latin: (m[2] ?? m[3]).replace(/\\'/g, "'") }));
const type = norm(champ('Type')), nom = champ('Nom');
if (nom.length < 2 || !ok(nom, 60)) stop('Le nom manque ou contient des caractères non acceptés.');
let quoi;
if (type === 'espece') {
  const e = { nom, latin: champ('Nom latin'), emoji: champ('Emoji'), de: champ('Allemand'), it: champ('Italien'), en: champ('Anglais') };
  if (!e.latin || !ok(e.latin, 90)) stop('Le nom latin manque ou contient des caractères non acceptés.');
  if (![e.de, e.it, e.en].every(x => ok(x, 60))) stop('Une traduction contient des caractères non acceptés.');
  if (!/^[^\x00-\x7F]{1,8}$/.test(e.emoji)) e.emoji = '🌿';
  const d = [...base, ...L.especes].find(x => norm(x.nom) === norm(nom) || norm(x.latin) === norm(e.latin));
  if (d) { dire(`Déjà dans la liste : « ${d.nom} » (${d.latin}).`); fermer('not planned'); process.exit(0); }
  L.especes.push(e); quoi = `espèce ${nom}`;
} else if (type === 'cultivar') {
  const esp = [...base, ...L.especes].find(x => norm(x.nom) === norm(champ('Espèce')));
  if (!esp) stop(`L'espèce « ${champ('Espèce').replace(/[^\p{L} '-]/gu, '')} » n'est pas dans la liste : ajoutez-la d'abord.`);
  if (L.cultivars.some(c => c.espece === esp.nom && norm(c.nom) === norm(nom))) { dire('Ce cultivar est déjà dans la liste.'); fermer('not planned'); process.exit(0); }
  L.cultivars.push({ espece: esp.nom, nom }); quoi = `cultivar ${nom} (${esp.nom})`;
} else stop('La ligne « Type » doit indiquer « espèce » ou « cultivar ».');

const tri = k => (a, b) => (k(a)).localeCompare(k(b), 'fr');
L.especes.sort(tri(x => x.nom)); L.cultivars.sort(tri(x => x.espece + ' ' + x.nom));
const lignes = t => t.map(x => '    ' + JSON.stringify(x)).join(',\n');
fs.writeFileSync(F, `{\n  "v": 1,\n  "especes": [\n${lignes(L.especes)}\n  ],\n  "cultivars": [\n${lignes(L.cultivars)}\n  ]\n}\n`);
run('git', ['config', 'user.name', 'liste-commune']);
run('git', ['config', 'user.email', 'liste-commune@users.noreply.github.com']);
run('git', ['add', F]);
run('git', ['commit', '-m', `Liste commune : ${quoi}`]);
run('git', ['push']);
dire(`✅ Ajouté à la liste commune : ${quoi}. Merci ! L'application le proposera à sa prochaine ouverture.`);
fermer('completed');
