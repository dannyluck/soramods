const { execSync } = require('child_process');
const https = require('https');

const WEBHOOK = process.env.DISCORD_WEBHOOK;
const SITE = 'https://soramods.pl/mods.html';
const IS_TEST = process.argv.includes('--test');

function getJson(ref) {
  try {
    return JSON.parse(execSync(`git show ${ref}:data/mods.json`).toString());
  } catch {
    return [];
  }
}

function sendWebhook(embeds) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ embeds });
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

function buildEmbed(mod, version) {
  const image = resolveImage(mod.image);
  const modUrl = `${SITE}?mod=${mod.title.replace(/ /g, '+')}`;

  const fields = [
    { name: 'Version', value: `\`${version.label}\``, inline: true },
    { name: 'Game Version', value: `\`${version.gameVersion || mod.gameVersion || 'N/A'}\``, inline: true },
  ];

  if (version.changelog) {
    const changelogLines = version.changelog
      .split('<br>')
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => `- ${line}`)
      .join('\n');

    fields.push({ name: 'Changelog', value: changelogLines, inline: false });
  }

  return {
    title: mod.title,
    url: modUrl,
    color: 0x00aaff,
    fields,
    ...(image && { image: { url: image } }),
  };
}

function buildTestEmbed() {
  const mods = JSON.parse(require('fs').readFileSync('../../data/mods.json', 'utf8'));
  const mod = mods[1];
  const version = (Array.isArray(mod.versions) && mod.versions[0]) || {
    label: mod.version || 'N/A',
    gameVersion: mod.gameVersion || 'N/A',
    changelog: null,
  };

  const embed = buildEmbed(mod, version);
  return {
    ...embed,
    color: 0x00ff88,
    footer: { text: '⚠️ To jest wiadomość testowa • soramods.pl' },
    timestamp: new Date().toISOString(),
  };
}

function resolveImage(image) {
  if (!image || image.includes('placehold.co')) return null;
  if (image.startsWith('https://')) return image;
  return `https://soramods.pl/${image.replace(/^\//, '')}`;
}

async function main() {
  if (IS_TEST) {
    console.log(JSON.stringify([buildTestEmbed()], null, 2));
    const status = await sendWebhook([buildTestEmbed()]);
    console.log(`Test webhook sent. Status: ${status}`);
    return;
  }

  const prev = getJson('HEAD~1');
  const curr = getJson('HEAD');
  const prevMap = Object.fromEntries(prev.map(m => [m.title, m]));

  const embeds = [];

  for (const mod of curr) {
    let modVersions = Array.isArray(mod.versions) ? mod.versions : [];
    if (modVersions.length === 0 && (mod.version || mod.url)) {
      modVersions = [{ label: mod.version || 'N/A', gameVersion: mod.gameVersion || 'N/A', changelog: null }];
    }

    const old = prevMap[mod.title];
    const prevVersions = (old && Array.isArray(old.versions)) ? old.versions.map(v => v.label) : [];

    const newVersions = modVersions.filter(v => !prevVersions.includes(v.label));
    if (newVersions.length === 0) continue;

    for (const v of newVersions) {
      embeds.push(buildEmbed(mod, v));
    }
  }

  if (embeds.length === 0) {
    console.log('No mod updates detected.');
    return;
  }

  for (let i = 0; i < embeds.length; i += 10) {
    const chunk = embeds.slice(i, i + 10);
    const status = await sendWebhook(chunk);
    console.log(`Webhook sent (${i / 10 + 1}). Status: ${status}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});