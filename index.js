require('dotenv').config({ quiet: true });
const path = require('node:path');
const express = require('express');
const axios = require('axios');

const fields = ['name', 'location', 'sound_source'];
const formTitle = 'Update Custom Object Form | Integrating With HubSpot I Practicum';

function createApp(client, objectType) {
  const app = express();
  const endpoint = '/crm/v3/objects/' + encodeURIComponent(objectType);
  app.set('view engine', 'pug');
  app.set('views', path.join(__dirname, 'views'));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use(express.urlencoded({ extended: false, limit: '8kb' }));

  app.get('/', async (req, res, next) => {
    try {
      const recordings = [];
      let after;
      do {
        const { data } = await client.get(endpoint, {
          params: { properties: fields.join(','), limit: 100, after }
        });
        recordings.push(...data.results.map(record => record.properties));
        after = data.paging?.next?.after;
      } while (after != null);
      res.render('homepage', { title: 'Field recordings', recordings });
    } catch (error) {
      next(error);
    }
  });

  app.get('/update-cobj', (req, res) => {
    res.render('updates', { title: formTitle, values: {} });
  });

  app.post('/update-cobj', async (req, res, next) => {
    const values = {};
    for (const field of fields) {
      const raw = req.body?.[field];
      values[field] = typeof raw === 'string' ? raw.trim() : '';
    }
    if (fields.some(field => !values[field] || values[field].length > 160)) {
      return res.status(422).render('updates', {
        title: formTitle, values, error: 'Enter 1 to 160 characters in each field.'
      });
    }
    try {
      await client.post(endpoint, { properties: values });
      res.redirect(303, '/');
    } catch (error) {
      next(error);
    }
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.too.large') {
      return res.status(413).send('Form exceeds the size limit.');
    }
    console.error('Recording request failed', error.response?.status || error.code || 'unknown');
    res.status(502).render('error', { title: 'Connection problem' });
  });
  return app;
}

if (require.main === module) {
  const { HUBSPOT_ACCESS_TOKEN: token, HUBSPOT_OBJECT_TYPE: objectType, PORT = 3000 } = process.env;
  if (!token || !objectType) {
    console.error('Set HUBSPOT_ACCESS_TOKEN and HUBSPOT_OBJECT_TYPE in .env before starting.');
    process.exitCode = 1;
  } else {
    const client = axios.create({
      baseURL: 'https://api.hubapi.com',
      headers: { Authorization: 'Bearer ' + token },
      timeout: 15000
    });
    createApp(client, objectType).listen(Number(PORT), '127.0.0.1', () => {
      console.log('Listening on http://127.0.0.1:' + PORT);
    });
  }
}
module.exports = { createApp };
