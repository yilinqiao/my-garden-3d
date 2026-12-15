'use strict';

const $ = id => document.getElementById(id);
const places = [...$('places').querySelectorAll('[data-place]')];
const records = new Map(walkRecords.map(record => [record.id, record]));
const specimens = gardenModel.plants.filter(plant => !plant.referenceOnly);
const plants = [...walkRecords.filter(record => /^S\d/.test(record.id)), ...specimens];
const names = new Map([...gardenModel.zones, ...plants, ...walkRecords].map(item => [item.id, item.name]));
const plantIds = new Set(plants.map(plant => plant.id));
const plantList = $('plant-list');
const drawer = $('plant-dialog');
const path = gardenCircuit;
let scene, currentPlace = 'all', selected = null, rideProgress = 0, playing = false;
let rideFrame, lastFrame, noticeTimer, joining;

for (const [id, [name]] of Object.entries(gardenViews)) {
  if (!places.some(button => button.dataset.place === id)) $('other-place').add(new Option(name, id));
}

function updatePlace(id) {
  currentPlace = id;
  const quick = places.some(button => button.dataset.place === id);
  for (const button of places) button.setAttribute('aria-pressed', String(button.dataset.place === id));
  $('other-place').value = quick ? '' : id;
}

function syncGumButton() {
  $('gum-tree').textContent = scene?.gumVisible === false ? '显示桉树' : '隐藏桉树';
}

function showPlant(id, focus = false) {
  selected = plantIds.has(id) ? id : null;
  $('selected-name').textContent = names.get(selected) || '';
  $('selection').hidden = !selected;
  scene.update(gardenModel, selected);
  if (!focus) return;
  stopRide(true);
  updatePlace('');
  scene.tags(true);
  if (records.has(id)) scene.lookAtRecord(records.get(id));
  else scene.focusPlant(id);
}

function go(id) {
  stopRide(true);
  showPlant(null);
  updatePlace(id);
  scene.tags(id !== 'triangle');
  if (id === 'triangle') scene.lookAtRecord(records.get('L25'));
  else scene.preset(id);
}

function drawPlants() {
  const query = $('plant-query').value.trim().toLowerCase();
  const rows = plants.filter(plant => plant.name.toLowerCase().includes(query));
  plantList.replaceChildren(...rows.map(({id, name}) => {
    const row = document.createElement('li');
    if (!scene) {
      row.textContent = name;
      return row;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(id === selected));
    const label = document.createElement('span');
    label.textContent = name;
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '›';
    button.append(label, arrow);
    button.addEventListener('click', () => {
      drawer.close();
      showPlant(id, true);
    });
    row.append(button);
    return row;
  }));
  $('no-plants').hidden = rows.length > 0;
  plantList.scrollTop = 0;
}

function stopRide(clear = false) {
  if (joining) scene?.stopWalking();
  joining = null;
  cancelAnimationFrame(rideFrame);
  playing = false;
  if (clear) $('ride-track').hidden = true;
  $('ride').textContent = $('ride-track').hidden || rideProgress >= 1 ? '▶ 漫游' : '▶ 继续';
}

function travel(progress) {
  rideProgress = progress;
  const distance = path.clockToDistance(progress);
  scene.travel(path, distance);
  $('progress').value = Math.round(progress * 1000);
  const place = path.place(distance);
  if (place !== currentPlace) updatePlace(place);
}

function advance(time) {
  const elapsed = Math.min(116, time - lastFrame);
  lastFrame = time;
  if (joining && !joining(elapsed)) joining = null;
  else if (!joining) travel(Math.min(1, rideProgress + elapsed / path.milliseconds));
  if (rideProgress < 1) rideFrame = requestAnimationFrame(advance);
  else stopRide();
}

function startRide() {
  if (playing) return stopRide();
  if ($('ride-track').hidden || rideProgress >= 1) {
    go('entry');
    travel(0);
  } else {
    joining = scene.rejoin(path, path.clockToDistance(rideProgress));
    if (!joining) return;
  }
  playing = true;
  $('ride-track').hidden = false;
  $('ride').textContent = 'Ⅱ 暂停';
  lastFrame = performance.now();
  rideFrame = requestAnimationFrame(advance);
}

function message(text) {
  clearTimeout(noticeTimer);
  $('message').textContent = text;
  $('message').hidden = false;
  noticeTimer = setTimeout(() => { $('message').hidden = true; }, 3500);
}

function showFallback() {
  stopRide(true);
  scene?.dispose();
  scene = null;
  $('scene').replaceChildren();
  for (const id of ['places', 'camera-tools', 'gesture', 'ride', 'gum-tree', 'selection']) $(id).hidden = true;
  $('visit-actions').hidden = false;
  $('model-preview').hidden = false;
  $('preview-status').textContent = '当前浏览器无法运行互动 3D，正在显示模型鸟瞰。';
  if (drawer.open) drawPlants();
}

$('show-plants').addEventListener('click', () => {
  stopRide();
  scene?.stopWalking();
  drawPlants();
  drawer.showModal();
  $('close-plants').focus();
});
$('close-plants').addEventListener('click', () => drawer.close());
$('plant-query').addEventListener('input', drawPlants);
$('clear-plant').addEventListener('click', () => showPlant(null));
for (const button of places) button.addEventListener('click', () => go(button.dataset.place));
$('other-place').addEventListener('change', event => { if (event.target.value) go(event.target.value); });
$('gum-tree').addEventListener('click', () => {
  scene.setGumVisible(!scene.gumVisible);
  syncGumButton();
});
$('reset').addEventListener('click', () => go('all'));
$('zoom-in').addEventListener('click', () => scene.zoom(1.24));
$('zoom-out').addEventListener('click', () => scene.zoom(1 / 1.24));
$('bird').addEventListener('click', () => { stopRide(true); scene.toggleBird(); });
$('ride').addEventListener('click', startRide);
$('progress').addEventListener('input', event => { stopRide(); travel(event.target.valueAsNumber / 1000); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopRide(); });

try {
  scene = createGardenScene($('scene'), {
    limitMobileResolution: matchMedia('(pointer: coarse)').matches,
    birdOnZoom: false,
    code: id => id,
    display: id => names.get(id) || id,
    onSelect: (id, fromModel) => { if (plantIds.has(id)) showPlant(id, !fromModel); },
    onExplore: () => { stopRide(true); updatePlace(''); showPlant(null); },
    onMessage: message,
    onFail: () => setTimeout(showFallback, 0),
    onBird: (active, limit) => {
      $('bird').textContent = active ? '返回原视角' : '鸟瞰';
      $('bird').setAttribute('aria-pressed', String(active));
      $('zoom-out').disabled = limit;
      syncGumButton();
    }
  });
  scene.update(gardenModel, null);
  const start = location.hash.slice(1);
  if (plantIds.has(start)) showPlant(start, true);
  else go(start === 'triangle' || Object.hasOwn(gardenViews, start) ? start : 'all');
  for (const id of ['places', 'camera-tools', 'gesture', 'visit-actions']) $(id).hidden = false;
  $('model-preview').hidden = true;
} catch (error) {
  console.warn('无法打开 3D 花园', error);
  showFallback();
}
