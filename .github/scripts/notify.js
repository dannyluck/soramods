const { execSync } = require('child_process');
const https = require('https');

const WEBHOOK = process.env.DISCORD_WEBHOOK;
const SITE = 'https://soramods.pl/mods.html';

function getJson(ref) {
  try {
    return JSON.parse(execSync(`git show ${ref}:data/mods.json`).toString());
  } catch {
    return [];
  }
}

function sendWebhook(content) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ content });
    const url = new URL(WEBHOOK);
    const req = https.request({
      hostname: url.hostname,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, res => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function main() {
  const prev = getJson('HEAD~1');
  const curr = getJson('HEAD');

  const prevMap = Object.fromEntries(prev.map(m => [m.title, m]));

  const updated = [];

  for (const mod of curr) {
    const old = prevMap[mod.title];

    const prevVersions = old ? old.versions.map(v => v.label) : [];
    const currVersions = mod.versions.map(v => v.label);
    const newVersions = mod.versions.filter(v => !prevVersions.includes(v.label));

    if (newVersions.length === 0) continue;

    for (const v of newVersions) {
      updated.push({
        title: mod.title,
        version: v.label,
        gameVersion: v.gameVersion || mod.gameVersion,
        url: v.url,
      });
    }
  }

  if (updated.length === 0) {
    console.log('No mod updates detected.');
    return;
  }

  for (const mod of updated) {
    // Tworzymy bezpieczny link do Twojej strony używając tytułu moda
    const safeTitle = encodeURIComponent(mod.title);
    const modPageUrl = `${SITE}?mod=${safeTitle}`;
    
    const modLink = `[${mod.title}](${modPageUrl})`;
    const content = `${modLink} \`[${mod.version}]\` — updated to ETS2 \`[${mod.gameVersion}]\``;
    
    const status = await sendWebhook(content);
    console.log(`Sent: ${mod.title} → HTTP ${status}`);
    // małe opóźnienie, aby uniknąć rate limitingu
    await new Promise(r => setTimeout(r, 500));
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
