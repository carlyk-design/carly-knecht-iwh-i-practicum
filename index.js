require('dotenv').config();
const path = require('node:path');
const express = require('express');
const axios = require('axios');
const TITLE = 'Update Custom Object Form | Integrating With HubSpot I Practicum';
const FIELDS = ['name', 'species', 'care_notes'];

function createApp({ client, token = process.env.PRIVATE_APP_ACCESS_TOKEN,
  objectType = process.env.HUBSPOT_OBJECT_TYPE || '2-75795187' } = {}) {
  const app = express();
  const hubspot = client || axios.create({
    baseURL: 'https://api.hubapi.com', timeout: 15000,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
  });
  const endpoint = `/crm/v3/objects/${encodeURIComponent(objectType)}`;
  app.set('view engine', 'pug');
  app.set('views', path.join(__dirname, 'views'));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  const form = (res, status, values = {}, error = null) =>
    res.status(status).render('updates', { title: TITLE, values, error });
  const ready = () => Boolean(client || token);

  app.get('/', async (req, res) => {
    const page = { title: 'Plants | Integrating With HubSpot I Practicum', plants: [], error: null };
    if (!ready()) {
      page.error = 'Configure PRIVATE_APP_ACCESS_TOKEN in your local .env file and restart the app.';
      return res.status(503).render('homepage', page);
    }
    try {
      let after;
      do {
        const { data } = await hubspot.get(endpoint, {
          params: { properties: FIELDS.join(','), limit: 100, ...(after ? { after } : {}) }
        });
        page.plants.push(...data.results);
        after = data.paging?.next?.after;
      } while (after);
      return res.render('homepage', page);
    } catch (error) {
      // Axios errors can include Authorization headers. Log only the status.
      console.error('Unable to read Plants. HTTP status:', error.response?.status || 'network error');
      page.error = 'Unable to load plants. Check your token, object ID, scopes, and connection.';
      return res.status(502).render('homepage', page);
    }
  });

  app.get('/update-cobj', (req, res) => form(res, 200));

  app.post('/update-cobj', async (req, res) => {
    const values = {};
    for (const field of FIELDS) {
      values[field] = typeof req.body?.[field] === 'string' ? req.body[field].trim() : '';
    }
    if (FIELDS.some(field => !values[field])) {
      return form(res, 400, values, 'Please complete Name, Species, and Care Notes.');
    }
    if (values.name.length > 100 || values.species.length > 150 || values.care_notes.length > 1000) {
      return form(res, 400, values, 'One or more fields exceed the allowed length.');
    }
    if (!ready()) return form(res, 503, values, 'Configure your private app token before saving.');
    try {
      await hubspot.post(endpoint, { properties: values });
      return res.redirect(303, '/');
    } catch (error) {
      console.error('Unable to create Plant. HTTP status:', error.response?.status || 'network error');
      return form(res, 502, values, 'HubSpot did not confirm the save. Check the Plants list before retrying to avoid duplicates.');
    }
  });
  return app;
}
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, '127.0.0.1', () => console.log(`Listening on http://localhost:${port}`));
}
module.exports = { createApp };
