import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync as r} from 'node:fs';
test('orbital art is deterministic non-data, decorative and hidden-safe; logo and updater untouched',()=>{
 const hero=r('components/hero-orbit.tsx','utf8'),css=r('components/market-polish.module.css','utf8'),footer=r('components/site-footer.tsx','utf8');
 assert.match(hero,/Array\.from\(\{length:216\}/);assert.match(hero,/aria-hidden="true"/);assert.match(hero,/ORIGINAL ART \/ NO QUOTE DATA/);assert.doesNotMatch(hero,/fetch\(|localStorage|sessionStorage|Math.random/);
 assert.match(css,/data-orbit-active="false".*dotField.*relayCore.*paused/);assert.doesNotMatch(footer,/<MotionControl/);
});
test('original optical artwork uses bounded local responsive assets, vector fallback and offscreen guard',()=>{
 const hero=r('components/hero-orbit.tsx','utf8'),css=r('app/preferences.css','utf8');
 for(const file of ['art/crypto-480-25dd18a08def.webp','art/crypto-960-2f5330f3c230.webp']){assert(hero.includes('/'+file));assert(r('public/'+file).length<65000);}
 assert.match(hero,/data.artReady|dataset.artReady/);assert.match(hero,/dataset.artFailed/);assert.match(css,/data-orbit-active=false.*animation-play-state:paused/s);assert.match(css,/observatory-schematic/);
});
