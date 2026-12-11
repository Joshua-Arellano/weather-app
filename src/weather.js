const ENDPOINT = 'https://api.openweathermap.org/data/2.5/weather'
const BAD_PAYLOAD = 'The weather service sent an unexpected response.'

export function buildUrl(city, apiKey) {
  if (!apiKey) throw new Error('Missing VITE_OWM_API_KEY')

  const url = new URL(ENDPOINT)
  url.searchParams.set('q', city)
  url.searchParams.set('units', 'metric')
  url.searchParams.set('appid', apiKey)
  return url.toString()
}

// OpenWeatherMap returns wind in m/s when units=metric.
export function toKmh(metersPerSecond) {
  return Math.round(metersPerSecond * 3.6)
}

export function messageForStatus(status, city) {
  if (status === 404) {
    return city.includes(',')
      ? `No city found for "${city}". Check the spelling or try another country code.`
      : `No city found for "${city}". Check the spelling or add a country code.`
  }
  if (status === 401 || status === 403) return 'Weather is unavailable right now. Try again later.'
  if (status === 429) return 'Too many lookups right now. Try again in a minute.'
  return 'The weather service is unavailable right now. Try again.'
}

// The reason is tracked by the caller, never guessed from an error name.
export function messageForTransportError(timedOut) {
  return timedOut
    ? 'The weather service took too long. Try again.'
    : 'No connection. Check your network.'
}

export function messageForBodyError(error) {
  return error.name === 'SyntaxError' ? BAD_PAYLOAD : error.message
}

// The only place that trusts the API shape: a bad payload shows a message instead of NaN on screen.
export function readWeather(data) {
  const condition = Array.isArray(data?.weather) ? data.weather[0] : undefined
  const main = data?.main
  const wind = data?.wind
  const name = data?.name
  const fields = [main?.temp, main?.feels_like, main?.humidity, wind?.speed]

  if (
    !fields.every(Number.isFinite) ||
    !condition?.description ||
    typeof name !== 'string' ||
    !name.trim()
  ) {
    throw new Error(BAD_PAYLOAD)
  }

  return {
    label: [name, data.sys?.country].filter(Boolean).join(', '),
    temperature: Math.round(main.temp),
    feelsLike: Math.round(main.feels_like),
    humidity: main.humidity,
    wind: toKmh(wind.speed),
    description: condition.description,
  }
}
