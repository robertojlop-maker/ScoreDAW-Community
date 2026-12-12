/* Classic script twins for English JSON banks; supports file:// without fetch/modules. */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),bank=path.join(root,'assets/voices');
const files=['english-diction.json','english-lexicon.json',...fs.readdirSync(path.join(bank,'en')).filter(n=>n.endsWith('.json')).map(n=>'en/'+n)];
let bytes=0;
for(const file of files){const data=fs.readFileSync(path.join(bank,file),'utf8'),out=path.join(root,'packs',file+'.js');
 const text='VozVivaPacks.add('+JSON.stringify(file)+','+JSON.stringify(data)+',"text");\n';
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,text);bytes+=Buffer.byteLength(text);
 // Execute each output against a strict receiver to check the complete payload, including escapes.
 const vm=require('vm');let restored;vm.runInNewContext(text,{VozVivaPacks:{add:(name,value,kind)=>{if(name!==file||kind!=='text')throw Error('Bad pack');restored=value;}}});
 if(restored!==data)throw Error('Pack mismatch '+file);
}
console.log(JSON.stringify({packs:files.length,bytes,verified:true}));
