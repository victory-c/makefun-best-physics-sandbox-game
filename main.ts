// SPDX-License-Identifier: MIT
// Packaging only; the playable, offline game lives in game/.
import { cpSync,mkdirSync,writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';
const root=fileURLToPath(new URL('.',import.meta.url));
const output=process.env.MAKEFUN_OUTPUT_DIR??'/output';
mkdirSync(output,{recursive:true});
for(const folder of ['game','screenshots'])cpSync(join(root,folder),join(output,folder),{recursive:true});
const caps={text_max_bytes:163840,screenshots:{max:4,max_bytes:262144},game_max_files:993,game_max_bytes:50331648,game_path_max_bytes:1000};
writeFileSync(join(output,'dossier.json'),buildDossier(output,caps));
