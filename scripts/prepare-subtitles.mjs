import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
const root=path.resolve('.cache/whisper'),marker=path.join(root,'version.txt'),version='b5907';
if(await fs.readFile(marker,'utf8').catch(()=>'')!==version){
  await fs.mkdir(root,{recursive:true});const zip=path.resolve('.cache/whisper-b5907.zip'),response=await fetch('https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip');
  if(!response.ok)throw new Error('No se pudo descargar el motor de subtítulos.');
  const file=await fs.open(zip,'w'),hash=createHash('sha256');let size=0;
  try{for await(const chunk of response.body){size+=chunk.length;if(size>9168428)throw new Error('Motor demasiado grande.');hash.update(chunk);await file.writeFile(chunk);}}finally{await file.close();}
  if(size!==9168428||hash.digest('hex')!=='ecca07b277d943e9b9f4712856a144b857271a6b333104e511e1988e80db582b')throw new Error('El motor no coincide con su checksum.');
  const result=spawnSync(path.join(process.env.SystemRoot||'C:/Windows','System32/tar.exe'),['-xf',zip,'-C',root],{windowsHide:true,encoding:'utf8'});if(result.status!==0)throw new Error(result.stderr);
  // The official archive has a Release directory. Keep its DLLs beside the CLI.
  async function flatten(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await flatten(file);else if(/\.(exe|dll)$/i.test(entry.name)&&dir!==root)await fs.copyFile(file,path.join(root,entry.name));}}
  await flatten(root);await fs.access(path.join(root,'whisper-cli.exe'));await fs.rm(zip);
  const license=await fetch('https://raw.githubusercontent.com/ggml-org/whisper.cpp/96ec4d9823e9d0211944172da35f9f29134af990/LICENSE');if(!license.ok)throw new Error('Falta la licencia del motor.');await fs.writeFile(path.join(root,'LICENSE.txt'),await license.text());await fs.writeFile(marker,version);
}
const fonts=path.resolve('public/fonts');await fs.mkdir(fonts,{recursive:true});
for(const [name,remote]of [['NotoSans-Regular.ttf','hinted/ttf/NotoSans/NotoSans-Regular.ttf'],['NotoSans-Bold.ttf','hinted/ttf/NotoSans/NotoSans-Bold.ttf'],['NotoSans-SemiBold.ttf','hinted/ttf/NotoSans/NotoSans-SemiBold.ttf'],['OFL.txt','LICENSE']]){
  const target=path.join(fonts,name);try{await fs.access(target);continue;}catch{}
  const r=await fetch(`https://raw.githubusercontent.com/notofonts/noto-fonts/ffebf8c1ee449e544955a7e813c54f9b73848eac/${remote}`);if(!r.ok)throw new Error(`No se pudo preparar ${name}`);await fs.writeFile(target,Buffer.from(await r.arrayBuffer()));
}
console.log('Motor local y fuente de subtítulos preparados.');
