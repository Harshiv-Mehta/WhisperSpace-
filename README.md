# Whisperspace Final

Whisperspace Final combines your separate frontend and backend into one deployable Node.js app. The frontend lives in `public/`, the API lives in `src/`, and Express serves both from a single repo.

## What changed

- Merged the static site and Express API into one project
- Removed the Firebase-only setup from the frontend
- Added MongoDB-backed whisper and reply routes
- Served the website and API from the same server
- Added environment-based configuration for local and production use
- Added a Render deployment file and clearer setup docs

## Project structure

```text
whisperspace-final/
|-- public/
|   |-- app.js
|   |-- index.html
|   |-- styles.css
|   `-- whispers.html
|-- src/
|   |-- models/
|   |   `-- Whisper.js
|   `-- routes/
|       `-- whispers.js
|-- .env.example
|-- .gitignore
|-- render.yaml
|-- package.json
`-- server.js
```

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

3. Set `MONGODB_URI` in `.env`.

4. Start the app:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:5000](http://localhost:5000)

## Deployment

### Render

1. Push this folder to a single GitHub repo.
2. Create a MongoDB Atlas database and copy the connection string.
3. In Render, create a new Web Service from the repo.
4. Render will detect `render.yaml`.
5. Set the `MONGODB_URI` environment variable in Render.
6. Deploy and open the generated URL.

### Recommended production setup

- Host code on GitHub
- Use MongoDB Atlas for the database
- Deploy the Node app on Render or Railway
- Keep secrets in environment variables only

## API endpoints

- `GET /api/health`
- `GET /api/whispers`
- `POST /api/whispers`
- `POST /api/whispers/:id/replies`

## Notes

- Whispers are limited to 280 characters.
- Replies are limited to 200 characters.
- The wall page includes client-side search for faster browsing.
- If MongoDB is unavailable, the server will fail fast so deployment issues are obvious.
