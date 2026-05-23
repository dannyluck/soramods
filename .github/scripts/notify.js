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

  const updates = [];

  for (const mod of curr) {
    // Obsługa nowo dodanych modów bez tablicy 'versions' (fallback do pól głównych)
    let modVersions = Array.isArray(mod.versions) ? mod.versions : [];
    if (modVersions.length === 0 && (mod.version || mod.url)) {
      modVersions = [{
        label: mod.version || 'N/A',
        gameVersion: mod.gameVersion || 'N/A',
        changelog: null
      }];
    }

    const old = prevMap[mod.title];
    const prevVersions = (old && Array.isArray(old.versions)) ? old.versions.map(v => v.label) : [];
    
    const newVersions = modVersions.filter(v => !prevVersions.includes(v.label));

    if (newVersions.length === 0) continue;

    updates.push({
      title: mod.title,
      gameVersion: mod.gameVersion,
      newVersions: newVersions.map(v => ({
        label: v.label,
        gameVersion: v.gameVersion || mod.gameVersion,
        changelog: v.changelog
      }))
    });
  }

  if (updates.length === 0) {
    console.log('No mod updates detected.');
    return;
  }

  let content = "";
  
  for (const mod of updates) {
    const safeTitle = mod.title.replace(/ /g, '+'); // Formatowanie spacji dla URL
    const modPageUrl = `${SITE}?mod=${safeTitle}`;

    for (const v of mod.newVersions) {
      content += `${mod.title} \`\`[${v.label}]\`\` — updated to ETS2 \`\`[${v.gameVersion}]\`\`\n`;
      if (v.changelog) {
        content += `Changelogs:\n${v.changelog}\n`;
      }
      content += '\n';
    }
  }

  // Zapobiegamy przekroczeniu limitu 2000 znaków Discorda
  if (content.length > 2000) {
    content = content.substring(0, 1990) + '...';
  }

  const status = await sendWebhook(content);
  console.log(`Webhook sent. Status: ${status}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
