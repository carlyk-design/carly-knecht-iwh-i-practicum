const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createApp } = require('../index');

async function serve(t, options) {
  const server = createApp(options).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}
const plant = name => ({ id: name, properties: { name, species: 'Monstera', care_notes: 'Indirect light' } });
const valid = { name: ' Fern ', species: ' Boston fern ', care_notes: ' Keep soil moist ' };
const post = values => ({ method: 'POST', redirect: 'manual',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(values) });

test('homepage fetches every page and escapes record text', async t => {
  const calls = [];
  const url = await serve(t, { client: { get: async (endpoint, options) => {
    calls.push({ endpoint, options });
    return { data: calls.length === 1
      ? { results: [plant('<script>alert(1)</script>')], paging: { next: { after: '101' } } }
      : { results: [plant('Ivy')] } };
  } } });
  const response = await fetch(url);
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].endpoint, '/crm/v3/objects/2-75795187');
  assert.equal(calls[0].options.params.properties, 'name,species,care_notes');
  assert.equal(calls[1].options.params.after, '101');
  assert.match(html, /Ivy/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /Add to this table/);
});

test('form has required title, fields, and homepage link', async t => {
  const url = await serve(t, { token: '' });
  const response = await fetch(url + '/update-cobj');
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /Update Custom Object Form \| Integrating With HubSpot I Practicum/);
  for (const name of ['name', 'species', 'care_notes']) assert.ok(html.includes(`name="${name}"`));
  assert.match(html, /Return to the homepage/);
});

test('valid form creates trimmed Plant properties and redirects home', async t => {
  const calls = [];
  const url = await serve(t, { client: { post: async (...args) => { calls.push(args); return { data: { id: '4' } }; } } });
  const response = await fetch(url + '/update-cobj', post(valid));
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/');
  assert.deepEqual(calls, [['/crm/v3/objects/2-75795187', { properties: { name: 'Fern', species: 'Boston fern', care_notes: 'Keep soil moist' } }]]);
});

test('invalid form never calls HubSpot and retains entered values', async t => {
  let calls = 0;
  const url = await serve(t, { client: { post: async () => { calls++; } } });
  const response = await fetch(url + '/update-cobj', post({ ...valid, name: ' ' }));
  assert.equal(response.status, 400);
  assert.match(await response.text(), /Boston fern/);
  const long = await fetch(url + '/update-cobj', post({ ...valid, name: 'x'.repeat(101) }));
  assert.equal(long.status, 400);
  assert.equal(calls, 0);
});

test('API failures produce helpful pages without leaking error details', async t => {
  const fail = async () => { throw { response: { status: 403 }, config: { headers: { Authorization: 'secret-token' } } }; };
  const url = await serve(t, { client: { get: fail, post: fail } });
  const home = await fetch(url);
  assert.equal(home.status, 502);
  assert.doesNotMatch(await home.text(), /secret-token/);
  const save = await fetch(url + '/update-cobj', post(valid));
  assert.equal(save.status, 502);
  const html = await save.text();
  assert.match(html, /avoid duplicates/);
  assert.doesNotMatch(html, /secret-token/);
});
