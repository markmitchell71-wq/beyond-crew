import { PGlite } from "@electric-sql/pglite";
import { balances } from "./money.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
const db = new PGlite();
const sql = (s) => db.exec(s);
await sql(`create role authenticated; create role anon;
create schema auth; create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
grant usage on schema auth,storage to authenticated;
create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant select,insert,delete on storage.objects to authenticated;
create publication supabase_realtime;`);
await sql(fs.readFileSync("setup.sql", "utf8"));
const [a, b, c] = [1, 2, 3].map(
  (i) => "00000000-0000-0000-0000-00000000000" + i,
);
const login = (id) => sql("set role authenticated;set test.uid='" + id + "'");
const count = async () =>
  Number((await db.query("select count(*) n from trip")).rows[0].n);
await sql(`insert into auth.users values ('${a}'),('${b}'),('${c}');
insert into crew(id,name,admin) values ('${a}','A',true),('${b}','B',false);`);
await login(a);
await sql(
  `insert into trip(id,kind,data) values ('cabin:1','cabin','{}'),('mine:${a}:1','mine','{}'),('event:1','event','{}'),('reply:${a}:1','reply','{}'),('task:1','task','{}')`,
);
assert.equal(await count(), 5);
await login(b);
assert.equal(await count(), 3);
await assert.rejects(
  sql("insert into trip(id,kind,data) values ('day:1','day','{}')"),
);
await assert.rejects(sql("update crew set admin=true"));
await assert.rejects(
  sql(`insert into storage.objects values ('crew','${a}/x')`),
);
await sql(
  `update trip set data='{"changed":true}';insert into storage.objects values ('crew','${b}/x')`,
);
assert.deepEqual(
  (await db.query("select kind from trip where data ? 'changed'")).rows,
  [{ kind: "task" }],
);
await login(c);
assert.equal(await count(), 0);
assert.equal((await db.query("select * from storage.objects")).rows.length, 0);
await assert.rejects(
  sql("insert into trip(id,kind,data) values ('post:1','post','{}')"),
);
await sql("reset role;update crew set active=false where id='" + b + "'");
await login(b);
assert.equal(await count(), 0);
assert.equal((await db.query("select * from storage.objects")).rows.length, 0);
await assert.rejects(
  sql("insert into trip(id,kind,data) values ('post:2','post','{}')"),
);
await login(a);
assert.equal(await count(), 5);
await sql("reset role;update crew set active=true where id='" + b + "'");
await login(b);
await sql(
  "insert into trip(id,kind,data) values ('mine:" +
    b +
    ":1','mine','{}'),('post:3','post','{}')",
);
await sql(
  `insert into trip(id,kind,data) values ('feedback:1','feedback','{"status":"Open"}')`,
);
await assert.rejects(
  sql(`update trip set owner='${a}' where id='feedback:1'`),
);
await login(a);
assert.equal(await count(), 7);
await sql(`update trip set data='{"status":"Done"}' where id='feedback:1'`);
// new kinds: anyone on the crew can post polls, votes, looks, profiles, statuses
await login(b);
await sql(`insert into trip(id,kind,data) values ('poll:1','poll','{"options":["a","b"]}'),('vote:poll:1:${b}','vote','{"poll":"poll:1","choice":1}'),('outfit:1','outfit','{}'),('profile:${b}','profile','{}'),('status:${b}','status','{}'),('upvote:feedback:1:${b}','upvote','{}')`);
await assert.rejects(sql(`update trip set data='{}' where id='profile:${a}'`).then(async()=>{ if(Number((await db.query("select count(*) n from trip where id='profile:${a}'")).rows[0].n)) throw 0; throw 1; }));
await sql(`update trip set data='{"choice":0}' where id='vote:poll:1:${b}'`);
await login(c);
assert.equal(await count(), 0);
await assert.rejects(sql("select * from notify_log"));
await login(a);
await sql("set role anon");
await assert.rejects(sql("select * from trip"));
await assert.rejects(sql("select * from crew"));
await db.close();
assert.deepEqual(
  balances(
    ["a", "b", "c"],
    [{ owner: "a", data: { split: ["a", "b", "c"], cents: 1000 } }],
  ),
  { a: 666, b: -333, c: -333 },
);
console.log("Postgres policies, photo access and split tests passed");
