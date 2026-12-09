const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createApp } = require('../index');

test('lists all pages and saves only valid recordings', async t => {
  const records = [];
  const endpoint = '/crm/v3/objects/2-test';
  const client = {
    async get(path, { params }) {
      assert.equal(path, endpoint);
      assert.equal(params.properties, 'name,location,sound_source');
      if (params.after === undefined) {
        return { data: {
          results: [{ properties: { name: 'First page' } }],
          paging: { next: { after: '42' } }
        } };
      }
      assert.equal(params.after, '42');
      return { data: { results: records } };
    },
    async post(path, record) {
      assert.equal(path, endpoint);
      records.push(record);
    }
  };
  const server = createApp(client, '2-test').listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const form = base + '/update-cobj';
  const send = fields => fetch(form, {
    method: 'POST', body: new URLSearchParams(fields), redirect: 'manual'
  });

  const formPage = await fetch(form);
  assert.match(await formPage.text(), /Return to the homepage/);
  assert.equal((await send({ name: '   ' })).status, 422);
  assert.equal(records.length, 0);

  const fields = { name: 'Wind & rain', location: 'West pier', sound_source: 'Waves' };
  const saved = await send(fields);
  assert.equal(saved.status, 303);
  assert.equal(saved.headers.get('location'), '/');
  assert.deepEqual(records, [{ properties: fields }]);
  const list = await fetch(base);
  assert.equal(list.status, 200);
  const html = await list.text();
  for (const value of ['First page', 'Wind &amp; rain', 'West pier', 'Waves']) {
    assert.ok(html.includes(value));
  }
});
