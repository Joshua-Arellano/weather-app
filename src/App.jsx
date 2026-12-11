import { useRef, useState } from 'react'
import {
  buildUrl,
  messageForBodyError,
  messageForStatus,
  messageForTransportError,
  readWeather,
} from './weather'
import './App.css'

const API_KEY = import.meta.env.VITE_OWM_API_KEY
const NO_KEY = 'Weather is unavailable right now.'
const TIMEOUT_MS = 10_000

if (!API_KEY) {
  console.error('Missing VITE_OWM_API_KEY. Copy .env.example to .env and add your key.')
}

// Resolves to null when the request never got a usable answer, throws when it got a bad one.
async function load(query, signal) {
  let response
  try {
    response = await fetch(buildUrl(query, API_KEY), { signal })
  } catch {
    return null
  }

  if (!response.ok) throw new Error(messageForStatus(response.status, query))

  try {
    return readWeather(await response.json())
  } catch (err) {
    // The abort and the connection can also fail while the body is still streaming.
    if (signal.aborted || err.name === 'TypeError') return null
    // Anything left is the service breaking its contract, unlike a 404 or a dead connection.
    console.error(err)
    throw new Error(messageForBodyError(err))
  }
}

function announcementFor(loading, weather) {
  if (loading) return 'Loading weather…'
  if (!weather) return ''
  return `Weather for ${weather.label}: ${weather.temperature} degrees Celsius, ${weather.description}`
}

export default function App() {
  const [city, setCity] = useState('')
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(API_KEY ? '' : NO_KEY)
  const inFlight = useRef(null)

  async function search(event) {
    event.preventDefault()
    const query = city.trim()
    if (!query || !API_KEY) return

    inFlight.current?.abort()
    const controller = new AbortController()
    inFlight.current = controller

    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, TIMEOUT_MS)

    setLoading(true)
    setError('')

    try {
      const result = await load(query, controller.signal)
      if (inFlight.current !== controller) return
      if (result) setWeather(result)
      else {
        setError(messageForTransportError(timedOut))
        setWeather(null)
      }
    } catch (err) {
      if (inFlight.current !== controller) return
      setError(err.message)
      setWeather(null)
    } finally {
      clearTimeout(timer)
      if (inFlight.current === controller) setLoading(false)
    }
  }

  return (
    <main className="app">
      <h1 className="sr-only">Weather</h1>

      <form className="search" onSubmit={search} role="search">
        <label className="sr-only" htmlFor="city">
          City
        </label>
        <input
          id="city"
          value={city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="Enter a city"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
        />
        <button type="submit">{loading ? 'Searching…' : 'Search'}</button>
      </form>

      <p className="sr-only" role="status">
        {announcementFor(loading, weather)}
      </p>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {weather ? (
        <section className="card">
          <h2 className="city">{weather.label}</h2>
          <p className="temp">{weather.temperature}°C</p>
          <p className="condition">{weather.description}</p>

          <dl className="details">
            <div>
              <dt>Feels like</dt>
              <dd>{weather.feelsLike}°C</dd>
            </div>
            <div>
              <dt>Humidity</dt>
              <dd>{weather.humidity}%</dd>
            </div>
            <div>
              <dt>Wind</dt>
              <dd>{weather.wind} km/h</dd>
            </div>
          </dl>
        </section>
      ) : (
        !loading &&
        !error && <p className="hint">Search a city, or a city and country code (Paris, FR).</p>
      )}
    </main>
  )
}
