import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
assert.match(source, /import \{ classifyBehavior \} from '\.\/behavior-model\.js'/);
assert.match(source, /import \{ classifySiteAction \} from '\.\/site-actions\.js'/);
assert.match(source, /const behavior = classifyBehavior\(question\)/);
assert.match(source, /const siteAction = classifySiteAction\(question\)/);
assert.match(source, /function performSiteAction\(action\)/);
assert.match(source, /scrollIntoView/);
assert.match(source, /save_previous_message/);
assert.match(source, /window\.history\.replaceState/);
assert.match(source, /new URL\\(window\\.location\\.href\\)/);
assert.match(source, /window\\._cinemaSwitchTab\\(action\\.tab\\)/);
assert.match(source, /window\\._homeTab\\(action\\.tab\\)/);
assert.match(source, /getBehaviorModelStats\\(\\)/);
assert.match(source, /getSiteActionTargets\\(\\)\\.length/);
assert.match(source, /const siteAction = classifySiteAction\(question\)/);
console.log('OK — classificador comportamental e roteador de ações ligados ao fluxo real de conversa.');
