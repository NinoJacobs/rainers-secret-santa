// Explicit development fixture reset; never an HTTP endpoint.
import {Pool} from 'pg';import {readFileSync} from 'node:fs';import {parseEnv} from 'node:util';import {freshDraw} from '../draw.js';
if(!process.argv.includes('--development-only'))throw Error('Pass --development-only to reset the QA draw.');
const production=parseEnv(readFileSync(new URL('../.env.main',import.meta.url),'utf8'));
if(new URL(process.env.DATABASE_URL!).hostname===new URL(production.DATABASE_URL!).hostname)throw Error('Refusing to reset production.');
const db=new Pool({connectionString:process.env.DATABASE_URL,max:1});try{await db.query("UPDATE santa_events SET state=$1 WHERE id='rainers-2026'",[freshDraw()]);await db.query('DELETE FROM santa_limits');console.log('Development QA draw and rate-limit fixtures reset. Production untouched.');}finally{await db.end();}
