import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildUrl,
  messageForBodyError,
  messageForStatus,
  messageForTransportError,
  readWeather,
  toKmh,
} from './weather.js'

test('buildUrl encodes the city and keeps the query string valid', () => {
  const url = new URL(buildUrl('Zürich & Co', 'key'))
  assert.equal(url.searchParams.get('q'), 'Zürich & Co')
  assert.equal(url.searchParams.get('units'), 'metric')
  assert.equal(url.searchParams.get('appid'), 'key')
})

test('buildUrl refuses to build a request without a key', () => {
  assert.throws(() => buildUrl('Oslo', ''))
})

test('toKmh converts m/s to whole km/h', () => {
  assert.equal(toKmh(0), 0)
  assert.equal(toKmh(1), 4)
  assert.equal(toKmh(5.5), 20)
})

test('messageForStatus names the city and adapts the advice to the query', () => {
  assert.match(messageForStatus(404, 'Paris'), /add a country code/)
  assert.match(messageForStatus(404, 'Paris, TX'), /try another country code/)
  assert.doesNotMatch(messageForStatus(404, 'Paris, TX'), /add a country code/)
  assert.match(messageForStatus(429), /Too many/)
  assert.match(messageForStatus(500), /unavailable/)
  // A rejected key is the owner's problem, so the visitor gets no internal detail.
  assert.doesNotMatch(messageForStatus(401), /key/i)
  assert.doesNotMatch(messageForStatus(403), /key/i)
})

test('messageForTransportError tells a timeout from a dead connection', () => {
  assert.match(messageForTransportError(true), /too long/)
  assert.match(messageForTransportError(false), /No connection/)
})

test('messageForBodyError names a parse failure and passes other messages through', () => {
  assert.match(messageForBodyError({ name: 'SyntaxError', message: 'Unexpected token <' }), /unexpected/)
  assert.equal(messageForBodyError({ name: 'Error', message: 'Custom' }), 'Custom')
})

test('readWeather normalises a good payload', () => {
  assert.deepEqual(
    readWeather({
      name: 'Oslo',
      sys: { country: 'NO' },
      main: { temp: 3.6, feels_like: 1.2, humidity: 81 },
      wind: { speed: 5 },
      weather: [{ description: 'light snow' }],
    }),
    {
      label: 'Oslo, NO',
      temperature: 4,
      feelsLike: 1,
      humidity: 81,
      wind: 18,
      description: 'light snow',
    },
  )
})

test('readWeather rejects any payload it could only render as NaN or blank', () => {
  const good = {
    name: 'Oslo',
    sys: { country: 'NO' },
    main: { temp: 3.6, feels_like: 1.2, humidity: 81 },
    wind: { speed: 5 },
    weather: [{ description: 'light snow' }],
  }

  const rejected = /unexpected response/

  assert.throws(() => readWeather(null), rejected)
  assert.throws(() => readWeather({ ...good, main: undefined }), rejected)
  assert.throws(() => readWeather({ ...good, wind: undefined }), rejected)
  assert.throws(() => readWeather({ ...good, weather: [] }), rejected)
  assert.throws(() => readWeather({ ...good, weather: 5 }), rejected)
  assert.throws(() => readWeather({ ...good, main: {}, wind: {}, weather: [{}] }), rejected)
  assert.throws(() => readWeather({ ...good, main: { ...good.main, temp: 'warm' } }), rejected)
  assert.throws(() => readWeather({ ...good, main: { ...good.main, humidity: NaN } }), rejected)
  assert.throws(() => readWeather({ ...good, wind: { speed: null } }), rejected)
  assert.throws(() => readWeather({ ...good, weather: [{ description: '' }] }), rejected)
  assert.throws(() => readWeather({ ...good, name: '' }), rejected)
})
