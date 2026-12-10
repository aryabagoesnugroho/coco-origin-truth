// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const A = '10000000-0000-4000-8000-000000000001';
const B = '10000000-0000-4000-8000-000000000002';
const V = '10000000-0000-4000-8000-000000000003';
const W = '10000000-0000-4000-8000-000000000004';
const C = '10000000-0000-4000-8000-000000000005';
const P = '20000000-0000-4000-8000-000000000001';
const Q = '20000000-0000-4000-8000-000000000002';
const X = '30000000-0000-4000-8000-000000000001';
const Y = '30000000-0000-4000-8000-000000000002';
const Z = '30000000-0000-4000-8000-000000000003';
let db: PGlite;
const sqlFile = (name: string) => readFileSync(new URL(`../../drizzle/migrations/${name}`, import.meta.url), 'utf8');
async function asUser(id: string) {
  await db.exec(`SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claim.sub', '${id}', true);`);
}
async function rows(table: string) {
  return (await db.query<{ id: string }>(`SELECT id FROM public.${table} ORDER BY id`)).rows.map(row => row.id);
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY, raw_user_meta_data jsonb NOT NULL DEFAULT '{}');
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
    GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;`);
  await db.exec(sqlFile('0000_cocotrace_core.sql'));
  // Legacy data must survive the additive schema and link to a product.
  await db.exec(`INSERT INTO auth.users(id) VALUES ('${A}'), ('${B}'), ('${V}'), ('${W}'), ('${C}');
    INSERT INTO public.batches(id,user_id,code,farm_name) VALUES ('${Z}', '${A}', 'LEGACY', 'Kebun lama');`);
  await db.exec(sqlFile('0001_cocotrace_product_traceability.sql'));
  await db.exec(sqlFile('0002_enforce_batch_links_and_legacy_ownership.sql'));
  await db.exec(`INSERT INTO public.user_roles(user_id,role) VALUES ('${A}','producer'),('${B}','producer'),('${V}','verifier'),('${W}','verifier'),('${C}','consumer');
    INSERT INTO public.products(id,producer_id,name) VALUES ('${P}','${A}','Gula Semut Banyumas'),('${Q}','${B}','Gula Kelapa Purbalingga');
    INSERT INTO public.batches(id,user_id,product_id,code,farm_name) VALUES ('${X}','${A}','${P}','BT-A','Kebun A'),('${Y}','${B}','${Q}','BT-B','Kebun B');
    INSERT INTO public.verifier_assignments(batch_id,verifier_id,assigned_by) VALUES ('${X}','${V}','${A}'),('${Y}','${W}','${B}');
    INSERT INTO public.inspections(batch_id,inspector_id) VALUES ('${X}','${V}'),('${Y}','${W}');
    INSERT INTO public.ai_analyses(batch_id,model_name,status,score) VALUES ('${X}','CocoTrace','completed',92),('${Y}','CocoTrace','completed',85);
    INSERT INTO public.verifications(batch_id,verifier_id,decision) VALUES ('${X}','${V}','approved'),('${Y}','${W}','pending');
    INSERT INTO public.blockchain_records(batch_id,record_type,payload,record_hash) VALUES ('${X}','registration','{}','hash-a'),('${Y}','registration','{}','hash-b');
    INSERT INTO public.distributions(batch_id,destination,quantity_kg) VALUES ('${X}','Banyumas',10),('${Y}','Purbalingga',20);`);
}, 60000);
beforeEach(async () => { await db.exec('BEGIN'); });
afterEach(async () => { await db.exec('ROLLBACK; RESET ROLE;'); });
afterAll(async () => { await db?.close(); });

describe('Relasi PostgreSQL CocoTrace', () => {
  it('membuat delapan tabel yang diminta dengan RLS', async () => {
    const names = ['profiles','products','batches','inspections','ai_analyses','verifications','blockchain_records','distributions'];
    const result = await db.query<{ relname: string; relrowsecurity: boolean }>(`SELECT relname,relrowsecurity FROM pg_class WHERE relnamespace='public'::regnamespace AND relname = ANY($1) ORDER BY relname`, [names]);
    expect(result.rows.map(row => row.relname)).toEqual([...names].sort());
    expect(result.rows.every(row => row.relrowsecurity)).toBe(true);
  });
  it('tidak menyimpan kolom password pada profiles', async () => {
    const result = await db.query<{ column_name: string }>(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles'`);
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.rows.filter(row => /password/i.test(row.column_name))).toEqual([]);
  });
  it('mempertahankan batch lama dan menghubungkannya ke produk', async () => {
    expect((await db.query<{ product_id: string }>(`SELECT product_id FROM public.batches WHERE id='${Z}'`)).rows[0]?.product_id).toBe(Z);
  });
  it('satu produsen dapat memiliki banyak produk dan satu produk banyak batch', async () => {
    await asUser(A);
    await db.exec(`INSERT INTO public.products(producer_id,name) VALUES ('${A}','Gula Cetak');
      INSERT INTO public.batches(user_id,product_id,farm_name) VALUES ('${A}','${P}','Kebun A kedua');`);
    expect((await db.query<{ count: number }>(`SELECT count(*)::int AS count FROM public.products WHERE producer_id='${A}'`)).rows[0]?.count).toBe(3);
    expect((await db.query<{ count: number }>(`SELECT count(*)::int AS count FROM public.batches WHERE product_id='${P}'`)).rows[0]?.count).toBe(2);
  });
  it('satu batch dapat memiliki banyak pemeriksaan dan riwayat verifikasi', async () => {
    await asUser(V);
    await db.exec(`INSERT INTO public.inspections(batch_id,inspector_id,status) VALUES ('${X}','${V}','passed');
      INSERT INTO public.verifications(batch_id,verifier_id,decision) VALUES ('${X}','${V}','approved');`);
    expect((await db.query<{ count: number }>(`SELECT count(*)::int AS count FROM public.inspections WHERE batch_id='${X}'`)).rows[0]?.count).toBe(2);
    expect((await db.query<{ count: number }>(`SELECT count(*)::int AS count FROM public.verifications WHERE batch_id='${X}'`)).rows[0]?.count).toBe(2);
  });
  it('satu batch hanya memiliki satu analisis AI', async () => {
    await expect(db.exec(`INSERT INTO public.ai_analyses(batch_id,model_name) VALUES ('${X}','kedua')`)).rejects.toMatchObject({ code: '23505' });
  });
  it('batch wajib terhubung dengan produk', async () => {
    await expect(db.exec(`INSERT INTO public.batches(user_id,farm_name) VALUES ('${A}','Tanpa produk')`)).rejects.toMatchObject({ code: '23502' });
  });
  it('batch tidak dapat dihubungkan dengan produk produsen lain', async () => {
    await expect(db.exec(`INSERT INTO public.batches(user_id,product_id,farm_name) VALUES ('${A}','${Q}','Salah pemilik')`)).rejects.toMatchObject({ code: '23503' });
  });
  it('setiap catatan blockchain wajib terhubung dengan batch yang ada', async () => {
    await expect(db.exec(`INSERT INTO public.blockchain_records(batch_id,record_type,payload,record_hash) VALUES ('99999999-0000-4000-8000-000000000001','registration','{}','invalid-batch')`)).rejects.toMatchObject({ code: '23503' });
  });
  it('profil dibuat otomatis oleh autentikasi tanpa password manual', async () => {
    const id = '10000000-0000-4000-8000-000000000099';
    await db.exec(`INSERT INTO auth.users(id,raw_user_meta_data) VALUES ('${id}','{"full_name":"Produsen Baru"}');`);
    expect((await db.query<{ full_name: string }>(`SELECT full_name FROM public.profiles WHERE id='${id}'`)).rows[0]?.full_name).toBe('Produsen Baru');
    expect((await db.query<{ count: number }>(`SELECT count(*)::int AS count FROM public.user_roles WHERE user_id='${id}'`)).rows[0]?.count).toBe(0);
  });
});

describe('Akses produsen dan verifikator', () => {
  it('produsen hanya membaca produk dan seluruh data batch miliknya', async () => {
    await asUser(A);
    expect(await rows('products')).toEqual([P,Z]);
    expect(await rows('batches')).toEqual([X,Z]);
    for (const table of ['inspections','ai_analyses','verifications','blockchain_records','distributions']) {
      expect((await db.query<{ batch_id: string }>(`SELECT batch_id FROM public.${table}`)).rows.map(row => row.batch_id)).toEqual([X]);
    }
  });
  it('produsen dapat mengubah produk sendiri tetapi tidak milik orang lain', async () => {
    await asUser(A);
    expect((await db.query(`UPDATE public.products SET name='Gula Semut Asli' WHERE id='${P}' RETURNING id`)).rows).toHaveLength(1);
    expect((await db.query(`UPDATE public.products SET name='Diambil alih' WHERE id='${Q}' RETURNING id`)).rows).toHaveLength(0);
  });
  it('produsen tidak bisa membuat produk atas nama orang lain', async () => {
    await asUser(A);
    await expect(db.exec(`INSERT INTO public.products(producer_id,name) VALUES ('${B}','Palsu')`)).rejects.toMatchObject({ code: '42501' });
  });
  it('verifikator hanya membaca pengajuan yang ditugaskan kepadanya', async () => {
    await asUser(V);
    expect(await rows('products')).toEqual([P]);
    expect(await rows('batches')).toEqual([X]);
    for (const table of ['inspections','ai_analyses','verifications','blockchain_records','distributions']) {
      expect((await db.query<{ batch_id: string }>(`SELECT batch_id FROM public.${table}`)).rows.map(row => row.batch_id)).toEqual([X]);
    }
  });
  it('verifikator tidak dapat memeriksa batch di luar penugasannya', async () => {
    await asUser(V);
    await expect(db.exec(`INSERT INTO public.inspections(batch_id,inspector_id) VALUES ('${Y}','${V}')`)).rejects.toMatchObject({ code: '42501' });
  });
  it('verifikator tidak dapat memverifikasi atas nama verifikator lain', async () => {
    await asUser(V);
    await expect(db.exec(`INSERT INTO public.verifications(batch_id,verifier_id,decision) VALUES ('${X}','${W}','approved')`)).rejects.toMatchObject({ code: '42501' });
  });
  it('penugasan dicabut menghentikan akses verifikator', async () => {
    await db.exec(`UPDATE public.verifier_assignments SET status='revoked' WHERE batch_id='${X}'`);
    await asUser(V);
    expect(await rows('batches')).toEqual([]);
    expect(await rows('inspections')).toEqual([]);
  });
  it('pengguna tidak dapat memberikan dirinya peran atau penugasan', async () => {
    await asUser(C);
    await expect(db.exec(`INSERT INTO public.user_roles(user_id,role) VALUES ('${C}','admin')`)).rejects.toMatchObject({ code: '42501' });
  });
  it('verifikator tidak dapat menugaskan dirinya pada batch lain', async () => {
    await asUser(V);
    await expect(db.exec(`INSERT INTO public.verifier_assignments(batch_id,verifier_id,assigned_by) VALUES ('${Y}','${V}','${V}')`)).rejects.toMatchObject({ code: '42501' });
  });
  it('produsen tidak dapat memalsukan status publikasi', async () => {
    await asUser(A);
    await expect(db.exec(`UPDATE public.products SET status='published',published_at=now() WHERE id='${P}'`)).rejects.toMatchObject({ code: '42501' });
  });
  it('produsen tidak dapat memindahkan catatan lama ke batch orang lain', async () => {
    await asUser(A);
    await expect(db.exec(`UPDATE public.batch_events SET batch_id='${Y}' WHERE batch_id='${X}'`)).rejects.toMatchObject({ code: '42501' });
  });
});

describe('Akses konsumen hanya untuk publikasi', () => {
  it('konsumen tidak melihat produk belum dipublikasikan', async () => {
    await asUser(C);
    expect(await rows('products')).toEqual([]);
    expect(await rows('batches')).toEqual([]);
    expect((await db.query<{ trace: unknown }>(`SELECT public.get_batch_trace('BT-A') AS trace`)).rows[0]?.trace).toBeNull();
  });
  it('pengunjung hanya melihat produk publik dan ringkasan batch publik tanpa data pribadi', async () => {
    await db.exec(`UPDATE public.products SET status='published',published_at=now() WHERE id='${P}'; UPDATE public.batches SET status='published' WHERE id='${X}'; SET LOCAL ROLE anon;`);
    expect(await rows('products')).toEqual([P]);
    const trace = (await db.query<{ trace: Record<string, unknown> }>(`SELECT public.get_batch_trace('BT-A') AS trace`)).rows[0]?.trace;
    expect(trace?.['product_name']).toBe('Gula Semut Banyumas');
    expect(trace?.['ai_score']).toBe(92);
    expect(trace).not.toHaveProperty('phone');
    expect(trace).not.toHaveProperty('notes');
    await expect(db.exec('SELECT * FROM public.profiles')).rejects.toMatchObject({ code: '42501' });
  });
  it('produk publik tidak membocorkan batch yang belum dipublikasikan', async () => {
    await db.exec(`UPDATE public.products SET status='published',published_at=now() WHERE id='${P}'; SET LOCAL ROLE anon;`);
    expect((await db.query<{ trace: unknown }>(`SELECT public.get_batch_trace('BT-A') AS trace`)).rows[0]?.trace).toBeNull();
  });
  it('konsumen yang masuk hanya melihat produk publik', async () => {
    await db.exec(`UPDATE public.products SET status='published',published_at=now() WHERE id='${P}'`);
    await asUser(C);
    expect(await rows('products')).toEqual([P]);
    expect(await rows('inspections')).toEqual([]);
    expect(await rows('distributions')).toEqual([]);
  });
});
