import postgres from "postgres";
const url = process.env.SUPABASE_DB_URL;
const sql = postgres(url, { ssl: "require", max: 1 });
const rows = await sql.unsafe(`SET search_path TO public, extensions; SELECT current_setting('search_path') AS path, to_regtype('geography') AS geog;`);
console.log(rows);
await sql.end();
