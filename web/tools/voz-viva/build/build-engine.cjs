/* Rebuild the same ES-module engine as a classic script for file:// pages.
 * Usage: node build/build-engine.cjs [path-to-esbuild]
 */
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),temporary=path.join(__dirname,'engine-generated.tmp.js');
const result=spawnSync(process.argv[2]||'esbuild',[path.join(root,'src/engine.mjs'),'--bundle','--format=iife','--global-name=VozExports','--define:import.meta.url=VV_ENGINE_URL','--target=es2020','--outfile='+temporary],{encoding:'utf8',windowsHide:true});
if(result.status!==0){process.stderr.write(result.stderr||String(result.error));process.exit(1);}
const hashes=['engine.mjs','project.mjs','dsp.mjs','pronunciation.mjs','english.mjs','neural.mjs'].filter(n=>fs.existsSync(path.join(root,'src',n))).map(n=>n+' '+crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'src',n))).digest('hex')).join('\n');
fs.writeFileSync(path.join(__dirname,'voz-viva-engine.js'),'/* Voz Viva classic bundle. Source SHA-256:\n'+hashes+'\n*/\n(function(global){"use strict";global.VozVivaFactory=function(VV_ENGINE_URL){\n'+fs.readFileSync(temporary,'utf8')+'\nreturn VozExports;};})(globalThis);\n');
fs.unlinkSync(temporary);console.log('Classic voice engine rebuilt');
