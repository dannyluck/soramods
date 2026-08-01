'use strict';

const DISCORD_ID = '1084235139715977247';
const fallbackHandle = 'sora';

document.addEventListener('DOMContentLoaded', async () => {
  const handle = document.getElementById('discord-handle');
  const copyButton = document.getElementById('copy-discord-btn');
  let username = fallbackHandle;

  try {
    const response = await fetch(`https://api.lanyard.rest/v1/users/${DISCORD_ID}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Lanyard returned ${response.status}`);
    const payload = await response.json();
    const data = payload?.data;
    if (!data?.discord_user) throw new Error('Discord profile unavailable');

    username = data.discord_user.username || fallbackHandle;
    const displayName = data.discord_user.global_name || username;
    document.getElementById('discord-name').textContent = displayName;
    handle.textContent = `@${username}`;

    const avatar = document.getElementById('discord-avatar');
    if (data.discord_user.avatar) {
      avatar.src = `https://cdn.discordapp.com/avatars/${data.discord_user.id}/${data.discord_user.avatar}.webp?size=256`;
    }

    const dot = document.getElementById('discord-status');
    const status = ['online', 'idle', 'dnd'].includes(data.discord_status) ? data.discord_status : 'offline';
    dot.className = `status-dot status-${status}`;
    dot.setAttribute('aria-label', status);
  } catch (error) {
    console.warn('Discord profile could not be loaded:', error);
    handle.textContent = `@${fallbackHandle}`;
  }

  copyButton?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(username);
      copyButton.textContent = 'Copied';
    } catch {
      copyButton.textContent = username;
    }
    window.setTimeout(() => { copyButton.textContent = 'Copy'; }, 1800);
  });
});
