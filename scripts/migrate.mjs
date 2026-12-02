import fs from 'node:fs/promises';
import path from 'node:path';
import postgres from 'postgres';
import { fileURLToPath } from 'node:url';

const url=process.env.SUPABASE_DB_URL;
if(!url){console.error('SUPABASE_DB_URL is required to apply the CIRQUVO schema.');process.exit(1)}
const sql=postgres(url,{ssl:'require',max:1,connect_timeout:20,idle_timeout:5});
const here=path.dirname(fileURLToPath(import.meta.url));
const dir=path.resolve(here,'../supabase/migrations');
try{
  const files=(await fs.readdir(dir)).filter(x=>x.endsWith('.sql')).sort();
  if(!files.length) throw new Error('No SQL migrations found.');
  for(const file of files){
    console.log(`Applying ${file}…`);
    const migration=await fs.readFile(path.join(dir,file),'utf8');
    await sql.unsafe(migration);
  }
  console.log(`Database ready. Applied ${files.length} CIRQUVO migration file(s).`);
}catch(error){console.error(error);process.exitCode=1}finally{await sql.end({timeout:5})}
