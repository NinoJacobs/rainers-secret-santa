import {Hono} from 'hono';import {cors} from 'hono/cors';import {bodyLimit} from 'hono/body-limit';import {createHash,timingSafeEqual} from 'node:crypto';import {Pool} from 'pg';import {attachDatabasePool} from '@neon/functions';import {DrawError,publicEvent,myResult,spin,resetDraw} from '../draw.js';
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:3,connectionTimeoutMillis:12000});attachDatabasePool(pool);
const app=new Hono(),origins=['https://ninojacobs.github.io','http://127.0.0.1:5180','http://localhost:5180'];
app.use('*',async(c,next)=>{c.header('Cache-Control','no-store');const origin=c.req.header('Origin');if(origin&&!origins.includes(origin))return c.json({error:'Origin not allowed.'},403);await next();});
app.use('*',cors({origin:origins,allowHeaders:['Content-Type','Authorization'],allowMethods:['GET','POST','OPTIONS'],maxAge:3600}));
app.use('*',bodyLimit({maxSize:2048,onError:c=>c.json({error:'Request too large.'},413)}));
app.onError((error,c)=>{if(error instanceof DrawError)return c.json({error:error.message},error.status as any);console.error('Santa API failed:',error.name);return c.json({error:'The Christmas elves lost the connection. Please try again.'},503);});
app.get('/health',c=>c.json({ok:true,app:'Rainers Secret Santa',protocol:3}));
function claim(c:any){const token=c.req.header('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!token)throw new DrawError(401,'Reopen the page to start your private draw.');return createHash('sha256').update(token).digest('hex');}
async function load(db:any,lock=false){const result=await db.query(`SELECT state FROM santa_events WHERE id='rainers-2026'${lock?' FOR UPDATE':''}`);if(!result.rows.length)throw new Error('Draw not initialized');return result.rows[0].state;}
async function rate(hash:string,max=40){const r=await pool.query('INSERT INTO santa_limits(claim,bucket,count) VALUES($1,$2,1) ON CONFLICT(claim,bucket) DO UPDATE SET count=santa_limits.count+1 RETURNING count',[hash,Math.floor(Date.now()/60000)]);if(r.rows[0].count>max)throw new DrawError(429,'Please wait a minute before trying again.');}
app.get('/event',async c=>c.json({event:publicEvent(await load(pool))}));
app.get('/me',async c=>{const hash=claim(c);await rate(hash);const state=await load(pool);return c.json({event:publicEvent(state),result:myResult(state,hash)});});
app.post('/spin',async c=>{const hash=claim(c);await rate(hash);let input:any;try{input=await c.req.json();}catch{throw new DrawError(400,'Choose your name first.');}if(!input||typeof input.name!=='string')throw new DrawError(400,'Choose your name first.');const db=await pool.connect();try{await db.query('BEGIN');const state=await load(db,true),before=state.revision;if(input.generation!==(state.generation||1)&&!(input.generation===undefined&&(state.generation||1)===1))throw new DrawError(409,'The draw changed. Refresh, choose your name and spin again.');const result=spin(state,input.name,hash);if(state.revision!==before)await db.query("UPDATE santa_events SET state=$1 WHERE id='rainers-2026'",[state]);await db.query('COMMIT');return c.json({result,event:publicEvent(state)});}catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}});
app.post('/reset',async c=>{
 claim(c);await rate('reset-attempts',8);
 let input:any;try{input=await c.req.json();}catch{throw new DrawError(400,'Enter the reset password.');}
 const password=process.env.SANTA_RESET_PASSWORD;if(!password)throw new DrawError(503,'Reset is temporarily unavailable.');
 if(!input||typeof input.password!=='string'||!timingSafeEqual(createHash('sha256').update(input.password).digest(),createHash('sha256').update(password).digest()))throw new DrawError(403,'Incorrect password. The draw has not been changed.');
 const db=await pool.connect();try{await db.query('BEGIN');const state=await load(db,true);if(input.generation!==(state.generation||1))throw new DrawError(409,'The draw changed. Check the current draw before resetting again.');const next=resetDraw(state);await db.query("UPDATE santa_events SET state=$1 WHERE id='rainers-2026'",[next]);await db.query('COMMIT');return c.json({event:publicEvent(next),result:null});}catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
});
app.notFound(c=>c.json({error:'Not found.'},404));export default app;
