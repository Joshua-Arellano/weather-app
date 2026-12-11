# Weather

Current temperature, feels-like, humidity and wind for any city. React + Vite, deployed to
GitHub Pages at https://Joshua-Arellano.github.io/weather-app/.

## Run it

```sh
npm install
cp .env.example .env      # then paste your free key from https://openweathermap.org/api
npm run dev
```

Without `VITE_OWM_API_KEY` the app says weather is unavailable and logs a hint for the developer.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm test` | Unit tests for the URL builder, unit conversion and response handling |
| `npm run lint` | ESLint |
| `npm run deploy` | Build and publish `dist/` to the `gh-pages` branch |

## API key

The key is read from `VITE_OWM_API_KEY`, so it is not in the source. It still ships inside the
built JavaScript — a browser app cannot keep a key secret. Treat it as public: use a free
OpenWeatherMap key, do not reuse it elsewhere, and rotate it if it leaks.

`npm run deploy` builds locally, so the key must be in `.env` when you run it.
