# Field recording archive

[Open Field Recordings in the HubSpot developer test account](https://app-ap1.hubspot.com/contacts/443998664/objects/2-286565082/views/all/list). This link requires HubSpot account access.

A small Express app catalogs field recordings. The homepage reads records from HubSpot and displays their name, location, and sound source. **Add to this table** opens the entry form. Saving a recording creates the CRM record and returns to the archive.

## Run locally

Use Node.js 22 or 24. In the project directory, run:

```sh
npm ci
```

Copy `.env.example` to `.env`. Set `HUBSPOT_ACCESS_TOKEN` to the private app token for the developer test account. The example supplies the object type ID for this account. Keep the token in the local, Git-ignored file.

```sh
npm start
```

Open http://127.0.0.1:3000. Set `PORT` in `.env` to use a different local port. To run the route tests with an in-memory CRM client, run `npm test`.

## HubSpot configuration

The developer test account is **Field Recording Practicum** (443998664). **Ronald’s Practicum Private App** has read and write scopes for custom schemas, custom object records, and contacts.

The **Field Recording** object uses three required text properties and supports associations with Contacts. Its [schema definition](hubspot/field-recording.json) lists the property names and labels. The three sample recordings are *Footbridge at dawn*, *Last ferry bell*, and *Rain on the glasshouse*.

## Routes

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/` | Fetch every page of field recordings and render `homepage.pug`. |
| GET | `/update-cobj` | Render the three-field form in `updates.pug`. |
| POST | `/update-cobj` | Validate the fields, create the recording in HubSpot, and redirect to the homepage. |
