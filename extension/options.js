/* options.js — extension options page (extension context = can request permissions) */
'use strict';

const ORIGINS = [
  'https://wallhaven.cc/*', 'https://w.wallhaven.cc/*', 'https://th.wallhaven.cc/*',
  'https://danbooru.donmai.us/*', 'https://cdn.donmai.us/*',
  'https://nekos.best/*', 'https://cdn.nekos.best/*'
];

const $ = (id) => document.getElementById(id);
const stateEl = $('state');
const hintEl = $('hint');

const cfgGet = (k, d) => new Promise((res) => chrome.storage.local.get({ [k]: d }, (o) => res(o[k])));
const cfgSet = (k, v) => new Promise((res) => chrome.storage.local.set({ [k]: v }, () => res(true)));

function hasPermission() {
  return new Promise((res) => {
    try { chrome.permissions.contains({ origins: ORIGINS }, (yes) => res(!!yes)); }
    catch (e) { res(false); }
  });
}

async function refresh() {
  const granted = await hasPermission();
  const offline = await cfgGet('offlineOnly', true);
  stateEl.textContent = '';
  const a = document.createElement('span');
  a.className = granted ? 'ok' : 'warn';
  a.textContent = granted ? 'Permission: granted' : 'Permission: not granted (zero network)';
  const b = document.createElement('span');
  b.className = offline ? 'warn' : 'ok';
  b.textContent = ' · mode: ' + (offline ? 'Fully local' : 'Online');
  stateEl.appendChild(a);
  stateEl.appendChild(b);
  hintEl.textContent = granted && offline
    ? 'The permission is granted but the network is blocked manually — the gallery runs as soon as you turn local mode off.'
    : (!granted ? 'Without the permission, packs, local uploads and saved images all keep working.' : '');
}

$('grant').addEventListener('click', () => {
  chrome.permissions.request({ origins: ORIGINS }, async (granted) => {
    if (granted) await cfgSet('offlineOnly', false);
    await refresh();
  });
});

$('revoke').addEventListener('click', () => {
  chrome.permissions.remove({ origins: ORIGINS }, async () => {
    await cfgSet('offlineOnly', true);
    await refresh();
  });
});

$('toggleOffline').addEventListener('click', async () => {
  const cur = await cfgGet('offlineOnly', true);
  await cfgSet('offlineOnly', !cur);
  await refresh();
});

$('clear').addEventListener('click', async () => {
  try {
    await chrome.runtime.sendMessage({ type: 'mts:imgClear' });
  } catch (e) {}
  hintEl.textContent = 'Image cache cleared.';
});

refresh();
