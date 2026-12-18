import fs from 'node:fs';
import path from 'node:path';
import type { LevelDef } from '../src/types/game';
import { solveLevelBFS } from './bfs-solver';

const levelsPath = path.resolve('src/data/levels.json');
const levels = JSON.parse(fs.readFileSync(levelsPath, 'utf-8')) as LevelDef[];

console.log(`Verifying ${levels.length} levels in src/data/levels.json via BFS...`);
let failed = 0;

for (const lvl of levels) {
  const res = solveLevelBFS(lvl, 100000);
  if (!res.solvable) {
    console.error(`FAIL Lv ${lvl.id} (${lvl.name}): ${res.reason}`);
    failed++;
  } else {
    const parMatch = res.optimalMoves === lvl.par ? 'OK' : `par=${lvl.par}, bfs=${res.optimalMoves}`;
    console.log(
      `PASS Lv ${String(lvl.id).padStart(2, '0')} [${lvl.tier.padEnd(6)}] ${lvl.name.padEnd(20)} | ${lvl.cols}x${lvl.rows} | optimal=${res.optimalMoves} (${parMatch})`
    );
  }
}

if (failed > 0) {
  console.error(`\nVerification failed: ${failed} unsolvable level(s).`);
  process.exit(1);
}
console.log(`\nVerified: 100% (${levels.length}/${levels.length}) levels are solvable!`);
