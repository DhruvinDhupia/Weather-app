import express from 'express'
import cors from 'cors'

const app = express()

app.use(cors())

const PORT = 3001

app.get('/api/weather', async (req, res) => {
  try {
    const { latitude, longitude } = req.query

    if (!latitude || !longitude) {
      return res.status(400).json({
        error: 'Latitude and longitude are required.',
      })
    }

    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${latitude}` +
      `&longitude=${longitude}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,is_day,precipitation,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m` +
      `&hourly=temperature_2m,weather_code,is_day,precipitation_probability,visibility` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum,uv_index_max` +
      `&timezone=auto` +
      `&forecast_days=7` +
      `&temperature_unit=celsius` +
      `&wind_speed_unit=kmh`

    const response = await fetch(url)

    if (!response.ok) {
      return res.status(response.status).json({
        error: 'Weather provider request failed.',
      })
    }

    const data = await response.json()

    res.json(data)

  } catch (error) {
    console.error(error)

    res.status(500).json({
      error: 'Internal server error.',
    })
  }
})

app.listen(PORT, () => {
  console.log(
    `Weather API server running on http://localhost:${PORT}`
  )
})