# Carly Knecht — Plants Practicum

Node.js application for Integrating With HubSpot I: Foundations. Uses Express, Axios, dotenv, and Pug to retrieve and create Plants records in a HubSpot developer test account.

## Developer test account

- Account: Developer test account - Carly Knecht (52517959)
- Custom object: Plants (2-75795187)
- [Open the Plants list in HubSpot](https://app.hubspot.com/contacts/52517959/objects/2-75795187/views/all/list)
- Associated object type: Contacts

| Property label | Internal name | Type |
| --- | --- | --- |
| Name | name | String |
| Species | species | String |
| Care Notes | care_notes | String |

Initial sample records: Moss, Ivy, and Sage. A fourth record, Fern, was created through the application during live testing.

## Local setup

Use Node.js 22 or newer. Clone this fork, then run:

```sh
npm install
cp .env.example .env
```

Set PRIVATE_APP_ACCESS_TOKEN in the local .env file to the private app token for the developer test account. HUBSPOT_OBJECT_TYPE is already set to 2-75795187 in .env.example. Keep .env private; it is excluded by .gitignore.

The private app needs read and write scopes for crm.schemas.custom, crm.objects.custom, and crm.objects.contacts.

```sh
npm start
```

Open http://localhost:3000.

If npm reports a permission error in its default cache, use:

```sh
npm install --cache "$HOME/.npm-practicum-cache"
```

## Routes and templates

| Method | Path | Purpose | Template |
| --- | --- | --- | --- |
| GET | / | Retrieve all Plants pages and display all three properties | homepage.pug |
| GET | /update-cobj | Show the new Plant form | updates.pug |
| POST | /update-cobj | Validate form data, create a Plant, and redirect home | updates.pug on validation errors |

The homepage includes Add to this table. The form includes Return to the homepage. Pug escapes displayed record values. API error logging excludes credentials.

## Verification

```sh
npm test
```

Five automated route and template tests passed in GitHub Actions. They cover pagination and escaped output, form fields and title, record creation and redirect, invalid input, and API failures. These tests use a simulated HubSpot client.

Live verification completed December 30, 2026: the app retrieved the three initial records, created Fern through the form, redirected to the homepage showing four records, and the new record was confirmed in the HubSpot Plants list.

## Starter repository

Forked from [HubSpot Academy's Foundations practicum starter](https://github.com/HubSpot-Academy/integrating-with-hubspot-i-foundations-practicum).
