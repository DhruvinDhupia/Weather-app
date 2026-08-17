import {
  useEffect,
  useState,
  useRef,
} from 'react'

import {
  Search,
  MapPin,
  Navigation,
  Settings,
  Droplets,
  Wind,
  Eye,
  Sun,
  Moon,
  Cloud,
  CloudSun,
  CloudRain,
  CloudLightning,
  Snowflake,
  LoaderCircle,
  X,
  Check,
  Star,
  Clock3,
  Trash2,
  Umbrella,
  Leaf,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ThermometerSun,
} from 'lucide-react'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import './App.css'


/* ========================================
   WEATHER INFO
   ======================================== */

const getWeatherInfo = (
  code,
  isDay = true
) => {

  if (code === 0) {
    return {
      text: 'Clear Sky',
      icon: isDay ? Sun : Moon,
      type: isDay
        ? 'clear-day'
        : 'clear-night',
    }
  }

  if (code === 1) {
    return {
      text: 'Mainly Clear',
      icon: isDay ? CloudSun : Cloud,
      type: isDay
        ? 'clear-day'
        : 'clear-night',
    }
  }

  if (code === 2) {
    return {
      text: 'Partly Cloudy',
      icon: isDay ? CloudSun : Cloud,
      type: isDay
        ? 'cloudy-day'
        : 'cloudy-night',
    }
  }

  if (code === 3) {
    return {
      text: 'Overcast',
      icon: Cloud,
      type: 'overcast',
    }
  }

  if ([45, 48].includes(code)) {
    return {
      text: 'Foggy',
      icon: Cloud,
      type: 'foggy',
    }
  }

  if (
    [51, 53, 55, 56, 57].includes(code)
  ) {
    return {
      text: 'Drizzle',
      icon: CloudRain,
      type: 'rain',
    }
  }

  if (
    [61, 63, 65, 66, 67, 80, 81, 82].includes(code)
  ) {
    return {
      text: 'Rainy',
      icon: CloudRain,
      type: 'rain',
    }
  }

  if (
    [71, 73, 75, 77, 85, 86].includes(code)
  ) {
    return {
      text: 'Snow',
      icon: Snowflake,
      type: 'snow',
    }
  }

  if (
    [95, 96, 99].includes(code)
  ) {
    return {
      text: 'Thunderstorm',
      icon: CloudLightning,
      type: 'storm',
    }
  }

  return {
    text: 'Unknown',
    icon: isDay ? Sun : Moon,
    type: isDay
      ? 'clear-day'
      : 'clear-night',
  }
}


/* ========================================
   SAFE NUMBER
   ======================================== */

const safeNumber = (
  value,
  decimals = 0
) => {

  if (
    value === null ||
    value === undefined ||
    Number.isNaN(Number(value))
  ) {
    return '--'
  }

  return Number(value).toFixed(
    decimals
  )
}


/* ========================================
   CLOSEST HOUR
   ======================================== */

const findClosestHour = (
  times,
  currentTime
) => {

  if (
    !times ||
    !times.length ||
    !currentTime
  ) {
    return 0
  }

  const currentTimestamp =
    new Date(
      currentTime
    ).getTime()

  let closestIndex = 0
  let smallestDifference =
    Infinity

  times.forEach(
    (time, index) => {

      const difference =
        Math.abs(
          new Date(
            time
          ).getTime() -
            currentTimestamp
        )

      if (
        difference <
        smallestDifference
      ) {

        smallestDifference =
          difference

        closestIndex = index
      }
    }
  )

  return closestIndex
}


/* ========================================
   AQI INFO
   ======================================== */

const getAqiInfo = (
  aqi
) => {

  if (
    aqi === null ||
    aqi === undefined ||
    Number.isNaN(Number(aqi))
  ) {
    return {
      label: 'Unavailable',
      className: 'aqi-unknown',
      description:
        'Air quality data is unavailable.',
    }
  }

  const value =
    Number(aqi)

  if (value <= 50) {
    return {
      label: 'Good',
      className: 'aqi-good',
      description:
        'Air quality is considered good.',
    }
  }

  if (value <= 100) {
    return {
      label: 'Moderate',
      className: 'aqi-moderate',
      description:
        'Air quality is acceptable.',
    }
  }

  if (value <= 150) {
    return {
      label:
        'Unhealthy for Sensitive Groups',
      className: 'aqi-sensitive',
      description:
        'Sensitive people may experience effects.',
    }
  }

  if (value <= 200) {
    return {
      label: 'Unhealthy',
      className: 'aqi-unhealthy',
      description:
        'Everyone may begin to experience health effects.',
    }
  }

  if (value <= 300) {
    return {
      label: 'Very Unhealthy',
      className:
        'aqi-very-unhealthy',
      description:
        'Health alert: increased risk for everyone.',
    }
  }

  return {
    label: 'Hazardous',
    className: 'aqi-hazardous',
    description:
      'Health warning of emergency conditions.',
  }
}


/* ========================================
   WEATHER MAP + RADAR ANIMATION
   ======================================== */

function WeatherMap({
  latitude,
  longitude,
}) {

  const mapRef =
    useRef(null)

  const mapInstanceRef =
    useRef(null)

  const locationMarkerRef =
    useRef(null)

  const radarLayerRef =
    useRef(null)

  const animationTimerRef =
    useRef(null)


  const [radarFrames, setRadarFrames] =
    useState([])

  const [currentFrame, setCurrentFrame] =
    useState(0)

  const [isPlaying, setIsPlaying] =
    useState(false)

  const [radarLoading, setRadarLoading] =
    useState(true)


  /* ========================================
     CREATE MAP ONCE
     ======================================== */

  useEffect(() => {

    if (!mapRef.current) {
      return
    }

    if (mapInstanceRef.current) {
      return
    }


    const initialLatitude =
      Number(latitude) || 27.0

    const initialLongitude =
      Number(longitude) || 75.75


    const map =
      L.map(
        mapRef.current,
        {
          zoomControl: false,
          attributionControl: true,
        }
      ).setView(
        [
          initialLatitude,
          initialLongitude,
        ],
        9
      )


    mapInstanceRef.current =
      map


    /* BASE MAP */

    L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution:
          '&copy; OpenStreetMap contributors',
      }
    ).addTo(map)


    /* ZOOM */

    L.control
      .zoom({
        position: 'bottomright',
      })
      .addTo(map)


    /* LOCATION MARKER */

    const locationIcon =
      L.divIcon({

        className:
          'weather-map-location-icon',

        html: `
          <div class="weather-map-pulse">
            <div class="weather-map-dot"></div>
          </div>
        `,

        iconSize: [
          30,
          30,
        ],

        iconAnchor: [
          15,
          15,
        ],
      })


    locationMarkerRef.current =
      L.marker(
        [
          initialLatitude,
          initialLongitude,
        ],
        {
          icon:
            locationIcon,
        }
      )
        .addTo(map)
        .bindPopup(
          'Selected location'
        )


    /* MAKE SURE THE MAP RENDERS CORRECTLY */

    setTimeout(() => {

      if (mapInstanceRef.current) {

        mapInstanceRef.current.invalidateSize()

      }

    }, 100)


    /* CLEANUP */

    return () => {

      if (animationTimerRef.current) {

        clearInterval(
          animationTimerRef.current
        )

        animationTimerRef.current =
          null
      }


      if (mapInstanceRef.current) {

        mapInstanceRef.current.remove()

        mapInstanceRef.current =
          null

        locationMarkerRef.current =
          null

        radarLayerRef.current =
          null
      }

    }

  }, [])


  /* ========================================
     FOLLOW SEARCHED / CURRENT LOCATION
     ======================================== */

  useEffect(() => {

    if (
      !mapInstanceRef.current ||
      latitude === null ||
      latitude === undefined ||
      longitude === null ||
      longitude === undefined
    ) {
      return
    }


    const nextLatitude =
      Number(latitude)

    const nextLongitude =
      Number(longitude)


    if (
      !Number.isFinite(nextLatitude) ||
      !Number.isFinite(nextLongitude)
    ) {
      return
    }


    const map =
      mapInstanceRef.current


    /* UPDATE MARKER */

    if (
      locationMarkerRef.current
    ) {

      locationMarkerRef.current.setLatLng([
        nextLatitude,
        nextLongitude,
      ])

    }


    /* MOVE MAP TO NEW LOCATION */

    map.flyTo(
      [
        nextLatitude,
        nextLongitude,
      ],
      9,
      {
        animate: true,
        duration: 0.9,
      }
    )


    /* KEEP MAP SIZE CORRECT AFTER MOVEMENT */

    setTimeout(() => {

      if (mapInstanceRef.current) {

        mapInstanceRef.current.invalidateSize()

      }

    }, 250)

  }, [
    latitude,
    longitude,
  ])


  /* ========================================
     FETCH RADAR FRAMES
     ======================================== */

  useEffect(() => {

    let cancelled =
      false


    const loadRadar =
      async () => {

        try {

          setRadarLoading(true)

          setIsPlaying(false)


          const response =
            await fetch(
              'https://api.rainviewer.com/public/weather-maps.json'
            )


          if (!response.ok) {

            throw new Error(
              'Radar unavailable'
            )

          }


          const data =
            await response.json()


          if (cancelled) {
            return
          }


          const pastFrames =
            data?.radar?.past || []


          if (
            pastFrames.length ===
            0
          ) {

            setRadarFrames([])

            setRadarLoading(false)

            return

          }


          const frames =
            pastFrames.map(
              (frame) => ({

                time:
                  frame.time,

                path:
                  frame.path,

                url:
                  `${data.host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`,
              })
            )


          setRadarFrames(frames)

          setCurrentFrame(
            frames.length - 1
          )

          setRadarLoading(false)

        } catch (error) {

          console.error(
            'Radar error:',
            error
          )

          if (!cancelled) {

            setRadarFrames([])

            setRadarLoading(false)

          }

        }

      }


    loadRadar()


    return () => {

      cancelled = true

    }

  }, [])


  /* ========================================
     CHANGE RADAR FRAME
     ======================================== */

  useEffect(() => {

    if (
      !mapInstanceRef.current ||
      radarFrames.length === 0
    ) {
      return
    }


    const frame =
      radarFrames[currentFrame]


    if (!frame) {
      return
    }


    if (radarLayerRef.current) {

      radarLayerRef.current.remove()

    }


    const radarLayer =
      L.tileLayer(
        frame.url,
        {
          opacity: 0.65,
          maxNativeZoom: 7,
          maxZoom: 19,
          zIndex: 10,
          updateWhenIdle: true,
          updateWhenZooming: false,
        }
      )


    radarLayer.addTo(
      mapInstanceRef.current
    )


    radarLayerRef.current =
      radarLayer

  }, [
    radarFrames,
    currentFrame,
  ])


  /* ========================================
     PLAY / PAUSE
     ======================================== */

  useEffect(() => {

    if (animationTimerRef.current) {

      clearInterval(
        animationTimerRef.current
      )

      animationTimerRef.current =
        null
    }


    if (
      !isPlaying ||
      radarFrames.length < 2
    ) {
      return
    }


    animationTimerRef.current =
      setInterval(
        () => {

          setCurrentFrame(
            (previous) => {

              if (
                previous >=
                radarFrames.length - 1
              ) {

                return 0

              }


              return previous + 1

            }
          )

        },
        700
      )


    return () => {

      if (animationTimerRef.current) {

        clearInterval(
          animationTimerRef.current
        )

        animationTimerRef.current =
          null
      }

    }

  }, [
    isPlaying,
    radarFrames.length,
  ])


  /* ========================================
     CONTROLS
     ======================================== */

  const previousFrame =
    () => {

      if (
        radarFrames.length === 0
      ) {
        return
      }

      setIsPlaying(false)

      setCurrentFrame(
        (previous) =>
          previous <= 0
            ? radarFrames.length - 1
            : previous - 1
      )
    }


  const nextFrame =
    () => {

      if (
        radarFrames.length === 0
      ) {
        return
      }

      setIsPlaying(false)

      setCurrentFrame(
        (previous) =>
          previous >=
          radarFrames.length - 1
            ? 0
            : previous + 1
      )
    }


  const togglePlayback =
    () => {

      if (
        radarFrames.length < 2
      ) {
        return
      }

      setIsPlaying(
        (previous) => !previous
      )
    }


  const formatRadarTime =
    (unixTime) => {

      if (!unixTime) {
        return '--'
      }

      return new Date(
        unixTime * 1000
      ).toLocaleTimeString(
        [],
        {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }
      )
    }


  const currentRadarTime =
    radarFrames.length > 0
      ? formatRadarTime(
          radarFrames[
            currentFrame
          ]?.time
        )
      : '--'


  return (

    <div className="weather-map-wrapper">

      {radarLoading && (

        <div className="weather-map-loading">

          <LoaderCircle
            size={14}
            className="loading-icon"
          />

          Loading radar...

        </div>

      )}


      <div
        ref={mapRef}
        className="weather-map"
      />


      <div className="weather-map-label">

        <span className="radar-dot"></span>

        Live precipitation radar

      </div>


      {!radarLoading &&
        radarFrames.length > 0 && (

        <div className="radar-time-label">

          {currentRadarTime}

        </div>

      )}


      {!radarLoading &&
        radarFrames.length > 1 && (

        <div className="radar-controls">

          <button
            className="radar-control-button"
            onClick={previousFrame}
            aria-label="Previous radar frame"
          >

            <ChevronLeft size={17} />

          </button>


          <button
            className="radar-play-button"
            onClick={togglePlayback}
            aria-label={
              isPlaying
                ? 'Pause radar'
                : 'Play radar'
            }
          >

            {isPlaying ? (

              <Pause
                size={17}
                fill="currentColor"
              />

            ) : (

              <Play
                size={17}
                fill="currentColor"
              />

            )}

          </button>


          <button
            className="radar-control-button"
            onClick={nextFrame}
            aria-label="Next radar frame"
          >

            <ChevronRight size={17} />

          </button>


          <div className="radar-timeline">

            <input
              type="range"
              min="0"
              max={
                radarFrames.length - 1
              }
              value={currentFrame}
              onChange={(event) => {

                setIsPlaying(false)

                setCurrentFrame(
                  Number(
                    event.target.value
                  )
                )

              }}
            />

          </div>

        </div>

      )}


      <a
        className="weather-map-attribution"
        href="https://www.rainviewer.com/"
        target="_blank"
        rel="noreferrer"
      >

        Weather data by RainViewer

      </a>

    </div>
  )
}

/* ========================================
   APP
   ======================================== */

function App() {

  const [city, setCity] =
    useState('Jaipur')

  const [searchInput, setSearchInput] =
    useState('')


  const [suggestions, setSuggestions] =
    useState([])

  const [showSuggestions, setShowSuggestions] =
    useState(false)

  const [searchingCities, setSearchingCities] =
    useState(false)


  const [weather, setWeather] =
    useState(null)

  const [airQuality, setAirQuality] =
    useState(null)


  const [loading, setLoading] =
    useState(true)

  const [aqiLoading, setAqiLoading] =
    useState(false)

  const [locationLoading, setLocationLoading] =
    useState(false)


  const [error, setError] =
    useState('')


  const [showSettings, setShowSettings] =
    useState(false)


  const [temperatureUnit, setTemperatureUnit] =
    useState(() => {



  return (
        localStorage.getItem(
          'weather-temperature-unit'
        ) || 'C'
      )

    })


  const [windUnit, setWindUnit] =
    useState(() => {

      return (
        localStorage.getItem(
          'weather-wind-unit'
        ) || 'kmh'
      )

    })


  const [timeFormat, setTimeFormat] =
    useState(() => {

      return (
        localStorage.getItem(
          'weather-time-format'
        ) || '12h'
      )

    })


  const [theme, setTheme] =
    useState(() => {

      return (
        localStorage.getItem(
          'weather-theme'
        ) || 'dark'
      )

    })


  const [favorites, setFavorites] =
    useState(() => {

      try {

        return JSON.parse(
          localStorage.getItem(
            'weather-favorites'
          ) || '[]'
        )

      } catch {

        return []

      }

    })


  const [recentLocations, setRecentLocations] =
    useState(() => {

      try {

        return JSON.parse(
          localStorage.getItem(
            'weather-recent'
          ) || '[]'
        )

      } catch {

        return []

      }

    })


  const [showLocations, setShowLocations] =
    useState(false)


  const [trendMetric, setTrendMetric] =
    useState('temperature')


  /* ========================================
     SETTINGS STORAGE
     ======================================== */

  useEffect(() => {

    localStorage.setItem(
      'weather-temperature-unit',
      temperatureUnit
    )

  }, [
    temperatureUnit,
  ])


  useEffect(() => {

    localStorage.setItem(
      'weather-wind-unit',
      windUnit
    )

  }, [
    windUnit,
  ])


  useEffect(() => {

    localStorage.setItem(
      'weather-time-format',
      timeFormat
    )

  }, [
    timeFormat,
  ])


  useEffect(() => {

    localStorage.setItem(
      'weather-theme',
      theme
    )

  }, [
    theme,
  ])


  useEffect(() => {

    localStorage.setItem(
      'weather-favorites',
      JSON.stringify(
        favorites
      )
    )

  }, [
    favorites,
  ])


  useEffect(() => {

    localStorage.setItem(
      'weather-recent',
      JSON.stringify(
        recentLocations
      )
    )

  }, [
    recentLocations,
  ])


  /* ========================================
     TEMPERATURE
     ======================================== */

  const convertTemperature =
    (celsius) => {

      if (
        celsius === null ||
        celsius === undefined ||
        Number.isNaN(
          Number(celsius)
        )
      ) {
        return '--'
      }


      if (
        temperatureUnit ===
        'F'
      ) {

        return Math.round(
          (Number(celsius) *
            9) /
            5 +
            32
        )

      }


      return Math.round(
        Number(celsius)
      )
    }


  const temperature =
    (value) => {

      const converted =
        convertTemperature(
          value
        )


      if (
        converted === '--'
      ) {
        return '--'
      }


      return `${converted}°`
    }


  /* ========================================
     WIND
     ======================================== */

  const convertWind =
    (kmh) => {

      if (
        kmh === null ||
        kmh === undefined ||
        Number.isNaN(
          Number(kmh)
        )
      ) {
        return '--'
      }


      if (
        windUnit ===
        'mph'
      ) {

        return (
          Number(kmh) *
          0.621371
        ).toFixed(1)

      }


      return Math.round(
        Number(kmh)
      )
    }


  const windSpeed =
    (value) => {

      const converted =
        convertWind(
          value
        )


      if (
        converted === '--'
      ) {
        return '--'
      }


      return `${converted} ${
        windUnit === 'mph'
          ? 'mph'
          : 'km/h'
      }`
    }


  /* ========================================
     TIME
     ======================================== */

  const formatTime =
    (dateString) => {

      if (!dateString) {
        return '--'
      }


      const date =
        new Date(
          dateString
        )


      if (
        timeFormat ===
        '24h'
      ) {

        return date.toLocaleTimeString(
          [],
          {
            hour:
              '2-digit',

            minute:
              '2-digit',

            hour12:
              false,
          }
        )

      }


      return date
        .toLocaleTimeString(
          [],
          {
            hour:
              'numeric',

            minute:
              '2-digit',

            hour12:
              true,
          }
        )
        .replace(
          /\s+/g,
          ' '
        )
    }


  const formatDay =
    (
      dateString,
      index
    ) => {

      if (
        index ===
        0
      ) {
        return 'Today'
      }


      return new Date(
        dateString
      ).toLocaleDateString(
        [],
        {
          weekday:
            'short',
        }
      )
    }


  /* ========================================
     RECENT LOCATIONS
     ======================================== */

  const addToRecent =
    (
      locationData
    ) => {

      if (
        !locationData ||
        !locationData.name
      ) {
        return
      }


      const newLocation = {

        name:
          locationData.name,

        country:
          locationData.country ||
          '',

        admin1:
          locationData.admin1 ||
          '',

        latitude:
          locationData.latitude,

        longitude:
          locationData.longitude,
      }


      setRecentLocations(
        (
          previous
        ) => {

          const filtered =
            previous.filter(
              (
                location
              ) =>
                !(
                  Math.abs(
                    location.latitude -
                      newLocation.latitude
                  ) <
                    0.001 &&
                  Math.abs(
                    location.longitude -
                      newLocation.longitude
                  ) <
                    0.001
                )
            )


          return [
            newLocation,
            ...filtered,
          ].slice(
            0,
            6
          )
        }
      )
    }


  /* ========================================
     LOCATION HELPERS
     ======================================== */

  const isSameLocation =
    (a, b) => {

      if (!a || !b) {
        return false
      }

      return (
        Math.abs(
          Number(a.latitude) -
            Number(b.latitude)
        ) < 0.001 &&
        Math.abs(
          Number(a.longitude) -
            Number(b.longitude)
        ) < 0.001
      )
    }


  const isCurrentLocation =
    (location) =>
      isSameLocation(
        location,
        weather?.location
      )


  /* ========================================
     FAVORITES
     ======================================== */

  const isFavorite =
    () => {

      const currentLocation =
        weather?.location


      if (
        !currentLocation
      ) {
        return false
      }


      return favorites.some(
        (
          favorite
        ) =>
          Math.abs(
            favorite.latitude -
              currentLocation.latitude
          ) <
            0.001 &&
          Math.abs(
            favorite.longitude -
              currentLocation.longitude
          ) <
            0.001
      )
    }


  const toggleFavorite =
    () => {

      const currentLocation =
        weather?.location


      if (
        !currentLocation
      ) {
        return
      }


      const favoriteLocation = {

        name:
          currentLocation.name ||
          'Unknown Location',

        country:
          currentLocation.country ||
          '',

        admin1:
          currentLocation.admin1 ||
          '',

        latitude:
          currentLocation.latitude,

        longitude:
          currentLocation.longitude,
      }


      const alreadyFavorite =
        favorites.some(
          (
            favorite
          ) =>
            Math.abs(
              favorite.latitude -
                favoriteLocation.latitude
            ) <
              0.001 &&
            Math.abs(
              favorite.longitude -
                favoriteLocation.longitude
            ) <
              0.001
        )


      if (
        alreadyFavorite
      ) {

        setFavorites(
          (
            previous
          ) =>
            previous.filter(
              (
                favorite
              ) =>
                !(
                  Math.abs(
                    favorite.latitude -
                      favoriteLocation.latitude
                  ) <
                    0.001 &&
                  Math.abs(
                    favorite.longitude -
                      favoriteLocation.longitude
                  ) <
                    0.001
                )
            )
        )

      } else {

        setFavorites(
          (
            previous
          ) => [
            favoriteLocation,
            ...previous,
          ].slice(
            0,
            10
          )
        )

      }
    }


  const removeFavorite =
    (location) => {

      setFavorites(
        (
          previous
        ) =>
          previous.filter(
            (
              favorite
            ) =>
              !(
                Math.abs(
                  favorite.latitude -
                    location.latitude
                ) <
                  0.001 &&
                Math.abs(
                  favorite.longitude -
                    location.longitude
                ) <
                  0.001
              )
          )
      )
    }


  const clearRecent =
    () => {

      setRecentLocations(
        []
      )

    }


  /* ========================================
     AIR QUALITY
     ======================================== */

  const fetchAirQuality =
    async (
      latitude,
      longitude
    ) => {

      try {

        setAqiLoading(
          true
        )


        const response =
          await fetch(
            `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide&hourly=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide&timezone=auto`
          )


        if (!response.ok) {

          throw new Error(
            'Air quality data unavailable.'
          )

        }


        const data =
          await response.json()


        setAirQuality(
          data
        )

      } catch (
        aqiError
      ) {

        console.error(
          'AQI ERROR:',
          aqiError
        )

        setAirQuality(
          null
        )

      } finally {

        setAqiLoading(
          false
        )

      }
    }


  /* ========================================
     WEATHER
     ======================================== */

  const fetchWeather =
    async (
      latitude,
      longitude,
      locationData = null
    ) => {

      try {

        setLoading(
          true
        )

        setError('')

        setShowSuggestions(
          false
        )


        const response =
          await fetch(
            `http://localhost:3001/api/weather?latitude=${latitude}&longitude=${longitude}`
          )


        if (!response.ok) {

          throw new Error(
            'Weather data could not be loaded.'
          )

        }


        const weatherData =
          await response.json()


        if (
          !weatherData.current ||
          weatherData
            .current
            .temperature_2m ===
            null
        ) {

          throw new Error(
            'Weather data is temporarily unavailable.'
          )

        }


        setWeather({

          ...weatherData,

          location:
            locationData,

        })


        if (
          locationData?.name
        ) {

          setCity(
            locationData.name
          )

          addToRecent(
            locationData
          )

        }


        setError('')


        fetchAirQuality(
          latitude,
          longitude
        )

      } catch (
        err
      ) {

        console.error(
          err
        )


        setError(
          err.message ||
            'Something went wrong while loading weather.'
        )

      } finally {

        setLoading(
          false
        )

      }
    }


  /* ========================================
     SEARCH
     ======================================== */

  const fetchSuggestions =
    async (
      query
    ) => {

      if (
        query.trim()
          .length < 2
      ) {

        setSuggestions(
          []
        )

        setShowSuggestions(
          false
        )

        return
      }


      try {

        setSearchingCities(
          true
        )


        const response =
          await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
              query.trim()
            )}&count=5&language=en&format=json`
          )


        if (!response.ok) {

          throw new Error(
            'Unable to search cities.'
          )

        }


        const data =
          await response.json()


        setSuggestions(
          data.results ||
            []
        )


        setShowSuggestions(
          (
            data.results ||
            []
          ).length >
            0
        )

      } catch {

        setSuggestions(
          []
        )

        setShowSuggestions(
          false
        )

      } finally {

        setSearchingCities(
          false
        )

      }
    }


  useEffect(
    () => {

      const timer =
        setTimeout(
          () => {

            fetchSuggestions(
              searchInput
            )

          },
          350
        )


      return () =>
        clearTimeout(
          timer
        )

    },
    [
      searchInput,
    ]
  )


  const selectSuggestion =
    (
      result
    ) => {

      const locationData = {

        name:
          result.name,

        country:
          result.country ||
          '',

        admin1:
          result.admin1 ||
          '',

        latitude:
          result.latitude,

        longitude:
          result.longitude,
      }


      setSearchInput(
        ''
      )

      setSuggestions(
        []
      )

      setShowSuggestions(
        false
      )

      setShowLocations(
        false
      )

      setError(
        ''
      )


      fetchWeather(
        result.latitude,
        result.longitude,
        locationData
      )
    }


  const searchCity =
    async (
      value = searchInput
    ) => {

      const query =
        value.trim()


      if (!query) {
        return
      }


      try {

        setLoading(
          true
        )

        setError(
          ''
        )

        setShowSuggestions(
          false
        )


        const response =
          await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
              query
            )}&count=1&language=en&format=json`
          )


        if (!response.ok) {

          throw new Error(
            'City search failed.'
          )

        }


        const data =
          await response.json()


        if (
          !data.results ||
          data.results.length ===
            0
        ) {

          throw new Error(
            `Could not find "${query}".`
          )

        }


        selectSuggestion(
          data.results[0]
        )

      } catch (
        err
      ) {

        setLoading(
          false
        )

        setError(
          err.message ||
            'Could not find that city.'
        )

      }
    }


  const clearSearch =
    () => {

      setSearchInput(
        ''
      )

      setSuggestions(
        []
      )

      setShowSuggestions(
        false
      )

    }


  /* ========================================
     SAVED LOCATION
     ======================================== */

  const loadSavedLocation =
    (
      location
    ) => {

      if (!location) {
        return
      }


      setShowLocations(
        false
      )

      setSearchInput(
        ''
      )

      setSuggestions(
        []
      )

      setShowSuggestions(
        false
      )

      setError(
        ''
      )


      fetchWeather(
        location.latitude,
        location.longitude,
        location
      )
    }


  /* ========================================
     EXACT LOCATION
     ======================================== */

  const useMyLocation =
    () => {

      if (
        locationLoading
      ) {
        return
      }


      if (
        !navigator.geolocation
      ) {

        setError(
          'Geolocation is not supported by your browser.'
        )

        return
      }


      setError(
        ''
      )

      setLocationLoading(
        true
      )

      setLoading(
        true
      )


      navigator.geolocation.getCurrentPosition(

        async (
          position
        ) => {

          const {
            latitude,
            longitude,
            accuracy,
          } =
            position.coords


          try {

            let locationData = {

              name:
                'Your Location',

              country:
                'India',

              admin1:
                '',

              latitude,

              longitude,

              accuracy,

            }


            try {

              const response =
                await fetch(
                  `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
                )


              if (
                response.ok
              ) {

                const data =
                  await response.json()


                locationData = {

                  name:
                    data.city ||
                    data.locality ||
                    data.principalSubdivision ||
                    'Your Location',

                  country:
                    data.countryName ||
                    'India',

                  admin1:
                    data.principalSubdivision ||
                    '',

                  latitude,

                  longitude,

                  accuracy,

                }

              }

            } catch (
              reverseError
            ) {

              console.log(
                'Reverse geocoding unavailable:',
                reverseError
              )

            }


            await fetchWeather(
              latitude,
              longitude,
              locationData
            )


            setError(
              ''
            )

          } catch (
            locationError
          ) {

            console.error(
              locationError
            )


            setError(
              'Could not load weather for your location.'
            )

          } finally {

            setLocationLoading(
              false
            )

          }

        },


        (
          geoError
        ) => {

          console.error(
            'GPS ERROR:',
            geoError.code,
            geoError.message
          )


          setLocationLoading(
            false
          )

          setLoading(
            false
          )


          if (
            geoError.code ===
            1
          ) {

            setError(
              'Location access was denied. Please allow location access for this website.'
            )

          } else if (
            geoError.code ===
            2
          ) {

            setError(
              'Your device could not determine your location.'
            )

          } else if (
            geoError.code ===
            3
          ) {

            setError(
              'Location request timed out. Please try again.'
            )

          } else {

            setError(
              'Unable to get your location.'
            )

          }

        },


        {

          enableHighAccuracy:
            true,

          timeout:
            15000,

          maximumAge:
            0,

        }
      )
    }


  /* ========================================
     INITIAL WEATHER
     ======================================== */

  useEffect(
    () => {

      fetchWeather(
        27.0,
        75.75,
        {

          name:
            'Jaipur',

          country:
            'India',

          admin1:
            'Rajasthan',

          latitude:
            27.0,

          longitude:
            75.75,

        }
      )

    },
    []
  )


  /* ========================================
     KEYBOARD
     ======================================== */

  const handleSearchKeyDown =
    (
      event
    ) => {

      if (
        event.key ===
        'Enter'
      ) {

        if (
          suggestions.length >
          0
        ) {

          selectSuggestion(
            suggestions[0]
          )

        } else {

          searchCity()

        }

      }


      if (
        event.key ===
        'Escape'
      ) {

        clearSearch()

      }

    }


  /* ========================================
     DATA
     ======================================== */

  const current =
    weather?.current

  const hourly =
    weather?.hourly

  const daily =
    weather?.daily


  const currentHourIndex =
    hourly &&
    current

      ? findClosestHour(
          hourly.time,
          current.time
        )

      : 0


  const weatherInfo =
    current

      ? getWeatherInfo(
          current.weather_code,
          current.is_day === 1
        )

      : {

          text:
            'Loading...',

          icon:
            Sun,

          type:
            'clear-day',

        }


  const CurrentIcon =
    weatherInfo.icon


  const weatherType =
    weatherInfo.type


  /* ========================================
     HOURLY
     ======================================== */

  const hourlyItems =
    hourly &&
    current

      ? Array.from(
          {
            length:
              12,
          },

          (
            _,
            index
          ) => {

            const i =
              currentHourIndex +
              index


            if (
              i >=
              hourly.time.length
            ) {

              return null

            }


            const info =
              getWeatherInfo(
                hourly
                  .weather_code[
                  i
                ],

                hourly.is_day[
                  i
                ] === 1
              )


            return {

              time:
                index === 0
                  ? 'Now'
                  : formatTime(
                      hourly.time[
                        i
                      ]
                    ),

              temperature:
                hourly
                  .temperature_2m[
                  i
                ],

              precipitation:
                hourly
                  .precipitation?.[
                  i
                ] ??
                0,

              precipitationProbability:
                hourly
                  .precipitation_probability?.[
                  i
                ] ??
                0,

              Icon:
                info.icon,

            }

          }
        ).filter(
          Boolean
        )

      : []


  /* ========================================
     WEATHER TREND DATA
     ======================================== */

  const trendItems =
    hourlyItems.slice(
      0,
      12
    )


  const trendValues =
    trendItems.map(
      (item) =>
        trendMetric === 'temperature'
          ? Number(
              item.temperature ?? 0
            )
          : Number(
              item.precipitationProbability ?? 0
            )
    )


  const trendMinRaw =
    trendValues.length
      ? Math.min(...trendValues)
      : 0


  const trendMaxRaw =
    trendValues.length
      ? Math.max(...trendValues)
      : 100


  const trendPadding =
    trendMetric === 'temperature'
      ? Math.max(2, (trendMaxRaw - trendMinRaw) * 0.18)
      : 10


  const trendMin =
    trendMetric === 'temperature'
      ? trendMinRaw - trendPadding
      : 0


  const trendMax =
    trendMetric === 'temperature'
      ? trendMaxRaw + trendPadding
      : 100


  const trendWidth = 560
  const trendHeight = 190
  const trendLeft = 24
  const trendRight = 16
  const trendTop = 18
  const trendBottom = 34


  const trendInnerWidth =
    trendWidth -
    trendLeft -
    trendRight


  const trendInnerHeight =
    trendHeight -
    trendTop -
    trendBottom


  const trendPoints =
    trendValues.map(
      (value, index) => {

        const x =
          trendItems.length <= 1
            ? trendLeft + trendInnerWidth / 2
            : trendLeft +
              (index /
                (trendItems.length - 1)) *
                trendInnerWidth

        const ratio =
          trendMax === trendMin
            ? 0.5
            : (value - trendMin) /
              (trendMax - trendMin)

        const y =
          trendTop +
          (1 - ratio) *
            trendInnerHeight

        return {
          x,
          y,
          value,
          item: trendItems[index],
        }
      }
    )


  const trendPolyline =
    trendPoints
      .map(
        (point) =>
          `${point.x},${point.y}`
      )
      .join(' ')


  const trendArea =
    trendPoints.length > 0
      ? `${trendLeft},${trendTop + trendInnerHeight} ${trendPolyline} ${trendPoints[trendPoints.length - 1].x},${trendTop + trendInnerHeight}`
      : ''


  const trendLabel =
    trendMetric === 'temperature'
      ? 'Temperature'
      : 'Rain chance'


  const trendUnit =
    trendMetric === 'temperature'
      ? '°'
      : '%'


  const trendCurrentValue =
    trendValues.length
      ? trendValues[0]
      : null


  const trendHighestValue =
    trendValues.length
      ? Math.max(...trendValues)
      : null


  const trendLowestValue =
    trendValues.length
      ? Math.min(...trendValues)
      : null


  /* ========================================
     DETAILS
     ======================================== */

  const visibility =
    hourly?.visibility?.[
      currentHourIndex
    ]


  const uvIndex =
    daily?.uv_index_max?.[
      0
    ]



  /* ========================================
   TEMPERATURE INSIGHT
     ======================================== */

  const actualTemperature =
    Number(
      current?.temperature_2m ?? 0
    )

  const apparentTemperature =
    Number(
      current?.apparent_temperature ??
        actualTemperature
    )

  const temperatureDifference =
    apparentTemperature -
    actualTemperature

  let temperatureInsight = null

  if (current) {

    const difference =
      Math.abs(
        temperatureDifference
      )

    if (difference >= 2) {

      const roundedDifference =
        Math.round(
          difference
        )

      if (temperatureDifference > 0) {

        let reason =
          'the current conditions'

        if (
          Number(
            current?.relative_humidity_2m ?? 0
          ) >= 70
        ) {
          reason = 'humidity'
        } else if (
          Number(
            current?.wind_speed_10m ?? 0
          ) < 10
        ) {
          reason = 'limited wind cooling'
        }

        temperatureInsight = {
          type: 'warmer',
          title: 'Feels warmer than it is',
          text: `It feels about ${roundedDifference}° warmer because of ${reason}.`,
        }

      } else {

        let reason =
          'the current conditions'

        if (
          Number(
            current?.wind_speed_10m ?? 0
          ) >= 20
        ) {
          reason = 'wind cooling'
        }

        temperatureInsight = {
          type: 'cooler',
          title: 'Feels cooler than it is',
          text: `It feels about ${roundedDifference}° cooler because of ${reason}.`,
        }

      }

    } else {

      temperatureInsight = {
        type: 'similar',
        title: 'Feels close to the actual temperature',
        text: 'The apparent temperature is very close to the measured temperature.',
      }

    }

  }


  const currentRainProbability =
    hourly
      ?.precipitation_probability?.[
      currentHourIndex
    ] ??
    0


  const next3HoursPrecipitation =
    hourly
      ?.precipitation
      ?.slice(
        currentHourIndex,
        currentHourIndex +
          3
      )
      .reduce(
        (
          total,
          value
        ) =>
          total +
          Number(
            value || 0
          ),
        0
      ) ??
    0


  /* ========================================
     SMART WEATHER ALERTS
     ======================================== */

  const currentPrecipitation =
    Number(
      hourly?.precipitation?.[
        currentHourIndex
      ] ??
        0
    )


  const currentWeatherCode =
    Number(
      current?.weather_code ??
        0
    )


  const currentWind =
    Number(
      current?.wind_speed_10m ??
        0
    )


  const currentTemperature =
    Number(
      current?.temperature_2m ??
        0
    )


  const currentUV =
    Number(
      uvIndex ??
        0
    )


  const currentVisibility =
    Number(
      visibility ??
        99999
    )


  const currentAqiForAlert =
    Number(
      airQuality?.current?.us_aqi ??
        -1
    )


  /* FIND THE NEXT MEANINGFUL RAIN WINDOW */

  let nextRainHourIndex =
    -1

  if (
    hourly?.precipitation_probability
  ) {

    const probabilities =
      hourly.precipitation_probability

    for (
      let offset = 1;
      offset <= 12;
      offset++
    ) {

      const index =
        currentHourIndex +
        offset

      if (
        index >=
        probabilities.length
      ) {
        break
      }

      if (
        Number(
          probabilities[index] ??
            0
        ) >= 50
      ) {
        nextRainHourIndex =
          index
        break
      }
    }
  }


  const nextRainProbability =
    nextRainHourIndex >= 0
      ? Number(
          hourly
            ?.precipitation_probability?.[
            nextRainHourIndex
          ] ??
            0
        )
      : 0


  const nextRainTime =
    nextRainHourIndex >= 0
      ? hourly?.time?.[
          nextRainHourIndex
        ]
      : null


  /*
     Every possible alert gets a priority.
     Only the highest-priority alert is shown.
     This prevents a weak UV warning from
     replacing a thunderstorm/heavy-rain warning.
  */

  const smartAlerts = []


  /* THUNDERSTORM */

  if (
    [95, 96, 99].includes(
      currentWeatherCode
    )
  ) {

    smartAlerts.push({

      priority: 100,

      type: 'storm',

      icon: CloudLightning,

      title:
        'Thunderstorm warning',

      text:
        'Thunderstorm conditions are currently active.',

    })
  }


  /* HEAVY RAIN */

  if (
    currentPrecipitation >= 7.5
  ) {

    smartAlerts.push({

      priority: 95,

      type: 'rain',

      icon: Umbrella,

      title:
        'Heavy rain',

      text:
        `${safeNumber(
          currentPrecipitation,
          1
        )} mm of precipitation is being reported right now.`,

    })

  } else if (
    currentPrecipitation > 0
  ) {

    smartAlerts.push({

      priority: 80,

      type: 'rain',

      icon: Umbrella,

      title:
        'Rain happening now',

      text:
        `${safeNumber(
          currentPrecipitation,
          1
        )} mm of precipitation is being reported.`,

    })
  }


  /* RAIN COMING SOON */

  if (
    currentPrecipitation <= 0 &&
    nextRainHourIndex >= 0 &&
    nextRainTime
  ) {

    const hoursAway =
      nextRainHourIndex -
      currentHourIndex

    smartAlerts.push({

      priority:
        hoursAway <= 1
          ? 78
          : 55,

      type: 'rain',

      icon: Umbrella,

      title:
        hoursAway <= 1
          ? 'Rain expected soon'
          : 'Rain expected later',

      text:
        `${Math.round(
          nextRainProbability
        )}% chance of rain around ${formatTime(
          nextRainTime
        )}.`,

    })
  }


  /* EXTREME HEAT */

  if (
    currentTemperature >= 40
  ) {

    smartAlerts.push({

      priority: 92,

      type: 'heat',

      icon: Sun,

      title:
        'Extreme heat',

      text:
        `Temperature is currently ${temperature(
          currentTemperature
        )}.`,

    })

  } else if (
    currentTemperature >= 37
  ) {

    smartAlerts.push({

      priority: 68,

      type: 'heat',

      icon: Sun,

      title:
        'High temperature',

      text:
        `Temperature is currently ${temperature(
          currentTemperature
        )}.`,

    })
  }


  /* AIR QUALITY */

  if (
    currentAqiForAlert >= 201
  ) {

    smartAlerts.push({

      priority: 91,

      type: 'aqi',

      icon: Leaf,

      title:
        'Very unhealthy air quality',

      text:
        `US AQI is ${Math.round(
          currentAqiForAlert
        )}. Air quality is currently very unhealthy.`,

    })

  } else if (
    currentAqiForAlert >= 151
  ) {

    smartAlerts.push({

      priority: 86,

      type: 'aqi',

      icon: Leaf,

      title:
        'Unhealthy air quality',

      text:
        `US AQI is ${Math.round(
          currentAqiForAlert
        )}. Air quality is currently unhealthy.`,

    })

  } else if (
    currentAqiForAlert >= 101
  ) {

    smartAlerts.push({

      priority: 64,

      type: 'aqi',

      icon: Leaf,

      title:
        'Air quality alert',

      text:
        `US AQI is ${Math.round(
          currentAqiForAlert
        )}. Air quality may be unhealthy for sensitive people.`,

    })
  }


  /* STRONG WIND */

  if (
    currentWind >= 50
  ) {

    smartAlerts.push({

      priority: 88,

      type: 'wind',

      icon: Wind,

      title:
        'Very strong winds',

      text:
        `Wind speed is currently ${windSpeed(
          currentWind
        )}.`,

    })

  } else if (
    currentWind >= 35
  ) {

    smartAlerts.push({

      priority: 62,

      type: 'wind',

      icon: Wind,

      title:
        'Strong winds',

      text:
        `Wind speed is currently ${windSpeed(
          currentWind
        )}.`,

    })
  }


  /* EXTREME UV */

  if (
    currentUV >= 11
  ) {

    smartAlerts.push({

      priority: 84,

      type: 'uv',

      icon: Sun,

      title:
        'Extreme UV index',

      text:
        `UV Index is ${Math.round(
          currentUV
        )}.`,

    })

  } else if (
    currentUV >= 8
  ) {

    smartAlerts.push({

      priority: 60,

      type: 'uv',

      icon: Sun,

      title:
        'High UV index',

      text:
        `UV Index is ${Math.round(
          currentUV
        )}. Consider sun protection.`,

    })
  }


  /* VISIBILITY */

  if (
    currentVisibility < 1000
  ) {

    smartAlerts.push({

      priority: 87,

      type: 'visibility',

      icon: Eye,

      title:
        'Very low visibility',

      text:
        `Visibility is currently ${(
          currentVisibility /
          1000
        ).toFixed(1)} km.`,

    })

  } else if (
    currentVisibility < 3000
  ) {

    smartAlerts.push({

      priority: 59,

      type: 'visibility',

      icon: Eye,

      title:
        'Low visibility',

      text:
        `Visibility is currently ${(
          currentVisibility /
          1000
        ).toFixed(1)} km.`,

    })
  }


  /* SORT BY IMPORTANCE */

  smartAlerts.sort(
    (a, b) =>
      b.priority -
      a.priority
  )


  /* SHOW ONLY THE MOST IMPORTANT ALERT */

  const alert =
    smartAlerts.length > 0
      ? smartAlerts[0]
      : null


  /* ========================================
     AQI
     ======================================== */

  const currentAqi =
    airQuality
      ?.current
      ?.us_aqi


  const aqiInfo =
    getAqiInfo(
      currentAqi
    )


  const currentPM25 =
    airQuality
      ?.current
      ?.pm2_5


  const currentPM10 =
    airQuality
      ?.current
      ?.pm10


  const currentOzone =
    airQuality
      ?.current
      ?.ozone


  const currentNO2 =
    airQuality
      ?.current
      ?.nitrogen_dioxide


  /* ========================================
     AQI DETAILED INSIGHT
     ======================================== */

  const aqiAdvice =
    currentAqi === null ||
    currentAqi === undefined
      ? 'Air quality information is currently unavailable.'
      : currentAqi <= 50
        ? 'Air quality is good. Outdoor activities are generally fine.'
        : currentAqi <= 100
          ? 'Air quality is acceptable. Unusually sensitive people may want to take it easier outdoors.'
          : currentAqi <= 150
            ? 'Sensitive groups should consider reducing prolonged or heavy outdoor activity.'
            : currentAqi <= 200
              ? 'Consider reducing prolonged or heavy outdoor activity.'
              : currentAqi <= 300
                ? 'Avoid prolonged outdoor activity when possible and consider reducing exposure.'
                : 'Health risk is high. Avoid outdoor exposure when possible.'


  const aqiProgress =
    currentAqi === null ||
    currentAqi === undefined
      ? 0
      : Math.min(
          100,
          Math.max(
            0,
            (Number(currentAqi) / 300) * 100
          )
        )


  const aqiPrimaryPollutant =
    currentPM25 !== null &&
    currentPM25 !== undefined &&
    Number(currentPM25) >= 35
      ? 'PM2.5 is elevated'
      : currentPM10 !== null &&
          currentPM10 !== undefined &&
          Number(currentPM10) >= 100
        ? 'PM10 is elevated'
        : 'No major particulate warning'


  /* ========================================
     RETURN
     ======================================== */

  return (

    <main
      className={`
        weather-app
        ${
          theme === 'light'
            ? 'light-theme'
            : ''
        }
        weather-${weatherType}
      `}
    >


      {/* ATMOSPHERE */}

      <div
        className={`
          weather-atmosphere
          atmosphere-${weatherType}
        `}
        aria-hidden="true"
      >

        {weatherType ===
          'rain' && (

          <div className="rain-layer">

            {Array.from(
              {
                length:
                  55,
              },
              (
                _,
                index
              ) => (

                <span
                  key={index}
                  className="raindrop"

                  style={{
                    left: `${
                      (index *
                        17.3) %
                      100
                    }%`,

                    animationDelay: `${
                      (index %
                        12) *
                      0.11
                    }s`,

                    animationDuration: `${
                      0.75 +
                      (index %
                        5) *
                        0.12
                    }s`,
                  }}
                />

              )
            )}

          </div>

        )}


        {weatherType ===
          'snow' && (

          <div className="snow-layer">

            {Array.from(
              {
                length:
                  35,
              },
              (
                _,
                index
              ) => (

                <span
                  key={index}
                  className="snowflake"

                  style={{
                    left: `${
                      (index *
                        29) %
                      100
                    }%`,

                    animationDelay: `${
                      (index %
                        10) *
                      0.35
                    }s`,

                    animationDuration: `${
                      5 +
                      (index %
                        5)
                    }s`,
                  }}
                />

              )
            )}

          </div>

        )}


        {weatherType ===
          'storm' && (

          <>

            <div className="storm-cloud" />

            <div className="lightning-flash" />

          </>

        )}


        {weatherType ===
          'foggy' && (

          <div className="fog-layer">

            <div />
            <div />
            <div />

          </div>

        )}

      </div>


      <div className="weather-screen">


        {/* HEADER */}

        <header className="top-bar">

          <div className="location">

            <div className="location-icon">

              <MapPin
                size={23}
                strokeWidth={2.2}
              />

            </div>


            <div className="location-text">

              <h1>

                {weather
                  ?.location
                  ?.name ||
                  city}

              </h1>


              <p>

                {weather
                  ?.location
                  ?.admin1

                  ? `${weather.location.admin1}, ${weather.location.country}`

                  : weather
                      ?.location
                      ?.country ||
                    'India'}

              </p>

            </div>

          </div>


          <div className="header-actions">


            <button
              className={`
                favorite-button
                ${
                  isFavorite()
                    ? 'favorite-active'
                    : ''
                }
              `}
              onClick={
                toggleFavorite
              }
            >

              <Star
                size={21}
                fill={
                  isFavorite()
                    ? 'currentColor'
                    : 'none'
                }
              />

            </button>


            <button
              className={`
                locations-button
                ${
                  showLocations
                    ? 'locations-active'
                    : ''
                }
              `}
              onClick={() =>
                setShowLocations(
                  (
                    previous
                  ) =>
                    !previous
                )
              }
            >

              <Clock3
                size={21}
              />

            </button>


            <button
              className="settings-button"
              onClick={() =>
                setShowSettings(
                  true
                )
              }
            >

              <Settings
                size={22}
              />

            </button>

          </div>

        </header>


        {/* LOCATIONS */}

        {showLocations && (

          <section className="locations-panel">


            <div className="locations-panel-header">

              <div>

                <h3>
                  Saved Locations
                </h3>

                <p>
                  {favorites.length} favorite{
                    favorites.length === 1 ? '' : 's'
                  } · {recentLocations.length} recent
                </p>

              </div>


              <button
                className="locations-close"
                onClick={() =>
                  setShowLocations(
                    false
                  )
                }
              >

                <X
                  size={18}
                />

              </button>

            </div>


            <div className="saved-section">


              <div className="saved-section-title">

                <div>

                  <Star
                    size={16}
                    fill="currentColor"
                  />

                  <span>
                    Favorites
                  </span>

                </div>


                <span>
                  {
                    favorites.length
                  }
                </span>

              </div>


              {favorites.length ===
              0 ? (

                <div className="empty-saved">

                  <Star
                    size={18}
                  />

                  <span>
                    No favorite locations yet
                  </span>

                </div>

              ) : (

                <div className="saved-list">

                  {favorites.map(
                    (
                      location,
                      index
                    ) => (

                      <div
                        className={`
                          saved-location
                          ${
                            isCurrentLocation(
                              location
                            )
                              ? 'saved-location-current'
                              : ''
                          }
                        `}
                        key={`
                          ${location.latitude}-
                          ${location.longitude}-
                          ${index}
                        `}
                      >

                        <button
                          className="saved-location-main"
                          onClick={() =>
                            loadSavedLocation(
                              location
                            )
                          }
                        >

                          <div className="saved-location-icon">

                            <MapPin
                              size={18}
                            />

                          </div>


                          <div className="saved-location-info">

                            <strong>
                              {
                                location.name
                              }
                            </strong>

                            <span>

                              {[
                                location.admin1,
                                location.country,
                              ]
                                .filter(
                                  Boolean
                                )
                                .join(
                                  ', '
                                )}

                            </span>

                          

                            {isCurrentLocation(
                              location
                            ) && (
                              <em className="saved-current-badge">
                                Current
                              </em>
                            )}
</div>

                        </button>


                        <button
                          className="remove-saved"
                          onClick={() =>
                            removeFavorite(
                              location
                            )
                          }
                        >

                          <Star
                            size={17}
                            fill="currentColor"
                          />

                        </button>

                      </div>

                    )
                  )}

                </div>

              )}

            </div>


            <div className="saved-section">


              <div className="saved-section-title">

                <div>

                  <Clock3
                    size={16}
                  />

                  <span>
                    Recent
                  </span>

                </div>


                {recentLocations.length >
                  0 && (

                  <button
                    className="clear-recent"
                    onClick={
                      clearRecent
                    }
                  >

                    <Trash2
                      size={14}
                    />

                    <span>
                      Clear
                    </span>

                  </button>

                )}

              </div>


              {recentLocations.length ===
              0 ? (

                <div className="empty-saved">

                  <Clock3
                    size={18}
                  />

                  <span>
                    No recent locations
                  </span>

                </div>

              ) : (

                <div className="saved-list">

                  {recentLocations.map(
                    (
                      location,
                      index
                    ) => (

                      <button
                        className={`
                          saved-location-main
                          recent-item
                          ${
                            isCurrentLocation(
                              location
                            )
                              ? 'saved-location-current'
                              : ''
                          }
                        `}
                        key={`
                          ${location.latitude}-
                          ${location.longitude}-
                          ${index}
                        `}
                        onClick={() =>
                          loadSavedLocation(
                            location
                          )
                        }
                      >

                        <div className="saved-location-icon">

                          <MapPin
                            size={18}
                          />

                        </div>


                        <div className="saved-location-info">

                          <strong>
                            {
                              location.name
                            }
                          </strong>

                          <span>

                            {[
                              location.admin1,
                              location.country,
                            ]
                              .filter(
                                Boolean
                              )
                              .join(
                                ', '
                              )}

                          </span>



                            {isCurrentLocation(
                              location
                            ) && (
                              <em className="saved-current-badge">
                                Current
                              </em>
                            )}
                        </div>

                      </button>

                    )
                  )}

                </div>

              )}

            </div>

          </section>

        )}


        {/* SEARCH */}

        <div className="search-container">

          <div className="search-bar">


            <div className="search-input-icon">

              <Search
                size={21}
              />

            </div>


            <input
              type="text"
              value={
                searchInput
              }
              onChange={(
                event
              ) =>
                setSearchInput(
                  event.target.value
                )
              }
              onFocus={() => {

                if (
                  suggestions.length >
                  0
                ) {

                  setShowSuggestions(
                    true
                  )

                }

              }}
              onKeyDown={
                handleSearchKeyDown
              }
              placeholder="Search for a city"
            />


            {searchInput && (

              <button
                className="clear-search"
                onClick={
                  clearSearch
                }
              >

                <X
                  size={15}
                />

              </button>

            )}


            <button
              className={`
                location-button
                ${
                  locationLoading
                    ? 'location-loading'
                    : ''
                }
              `}
              onClick={
                useMyLocation
              }
              disabled={
                locationLoading
              }
            >

              {locationLoading ? (

                <LoaderCircle
                  size={19}
                  className="loading-icon"
                />

              ) : (

                <Navigation
                  size={19}
                />

              )}

            </button>


            <button
              className="search-button"
              onClick={() =>
                searchCity()
              }
            >

              <Search
                size={20}
              />

            </button>

          </div>


          {showSuggestions && (

            <div className="search-suggestions">


              {searchingCities ? (

                <div className="suggestion-loading">

                  <LoaderCircle
                    size={18}
                    className="loading-icon"
                  />

                  <span>
                    Searching cities...
                  </span>

                </div>

              ) : (

                suggestions.map(
                  (
                    result,
                    index
                  ) => (

                    <button
                      className="suggestion"
                      key={`
                        ${result.id}-
                        ${index}
                      `}
                      onClick={() =>
                        selectSuggestion(
                          result
                        )
                      }
                    >

                      <div className="suggestion-icon">

                        <MapPin
                          size={18}
                        />

                      </div>


                      <div className="suggestion-info">

                        <strong>
                          {
                            result.name
                          }
                        </strong>

                        <span>

                          {[
                            result.admin1,
                            result.country,
                          ]
                            .filter(
                              Boolean
                            )
                            .join(
                              ', '
                            )}

                        </span>

                      </div>

                    </button>

                  )
                )

              )}

            </div>

          )}

        </div>


        {/* ERROR */}

        {error && (

          <div className="error-message">

            {
              error
            }

          </div>

        )}


        {/* HERO */}

        <section className="hero-weather">


          {loading ? (

            <div className="loading">

              <LoaderCircle
                size={40}
                className="loading-icon"
              />

              <p>

                {locationLoading
                  ? 'Finding your exact location...'
                  : 'Loading weather...'}

              </p>

            </div>

          ) : current ? (

            <>

              <p className="date">

                {new Date(
                  current.time
                ).toLocaleDateString(
                  [],
                  {
                    weekday:
                      'long',

                    month:
                      'long',

                    day:
                      'numeric',
                  }
                )}

              </p>


              <div className="sun weather-icon-main">

                <CurrentIcon
                  size={82}
                  strokeWidth={1.4}
                />

              </div>


              <div className="temperature">

                {temperature(
                  current.temperature_2m
                )}

              </div>


              <h2>
                {
                  weatherInfo.text
                }
              </h2>


              <p className="feels">

                Feels like{' '}

                {temperature(
                  current.apparent_temperature
                )}

              </p>


              <div className="high-low">

                <span>

                  H{' '}

                  {temperature(
                    daily
                      ?.temperature_2m_max?.[
                      0
                    ]
                  )}

                </span>


                <span>

                  L{' '}

                  {temperature(
                    daily
                      ?.temperature_2m_min?.[
                      0
                    ]
                  )}

                </span>

              </div>



              {temperatureInsight && (

                <div
                  className={`temperature-insight insight-${temperatureInsight.type}`}
                >

                  <div className="temperature-insight-icon">
                    <ThermometerSun
                      size={18}
                      strokeWidth={2}
                    />
                  </div>

                  <div className="temperature-insight-content">

                    <strong>
                      {temperatureInsight.title}
                    </strong>

                    <span>
                      {temperatureInsight.text}
                    </span>

                  </div>

                </div>

              )}
            </>

          ) : null}

        </section>


        {/* ALERT */}

        {!loading &&
          alert && (

            <section
              className={`
                weather-alert
                alert-${alert.type}
              `}
            >

              <div className="alert-icon">

                <alert.icon
                  size={20}
                />

              </div>


              <div className="alert-content">

                <strong>
                  {
                    alert.title
                  }
                </strong>

                <span>
                  {
                    alert.text
                  }
                </span>

              </div>

            </section>

          )}


        {/* HOURLY */}

        <section className="section hourly-section">


          <div className="section-title">

            <h3>
              Hourly Forecast
            </h3>

            <span>
              Next 12 hours
            </span>

          </div>


          <div className="hourly hourly-enhanced">

            {hourlyItems.map(
              (
                item,
                index
              ) => {

                const Icon =
                  item.Icon


                return (

                  <div
                    className={`
                      hour
                      hour-enhanced
                      ${
                        index ===
                        0
                          ? 'active'
                          : ''
                      }
                    `}
                    key={`
                      ${item.time}-
                      ${index}
                    `}
                  >

                    <span className="hour-time">

                      {
                        item.time
                      }

                    </span>


                    <Icon
                      size={28}
                    />


                    <strong className="hour-temperature">

                      {temperature(
                        item.temperature
                      )}

                    </strong>


                    <div className="hour-rain">

                      <div className="hour-rain-probability">

                        <Umbrella
                          size={11}
                        />

                        <span>

                          {Math.round(
                            item.precipitationProbability
                          )}%

                        </span>

                      </div>


                      <small>

                        {safeNumber(
                          item.precipitation,
                          1
                        )}{' '}
                        mm

                      </small>

                    </div>

                  </div>

                )

              }
            )}

          </div>

        </section>


        {/* WEATHER TRENDS */}

        <section className="section trend-section">

          <div className="section-title trend-title-row">

            <div>

              <h3>
                Weather Trends
              </h3>

              <span className="trend-subtitle">
                Next 12 hours
              </span>

            </div>


            <div className="trend-tabs">

              <button
                className={
                  trendMetric === 'temperature'
                    ? 'active'
                    : ''
                }
                onClick={() =>
                  setTrendMetric(
                    'temperature'
                  )
                }
              >
                Temp
              </button>

              <button
                className={
                  trendMetric === 'rain'
                    ? 'active'
                    : ''
                }
                onClick={() =>
                  setTrendMetric(
                    'rain'
                  )
                }
              >
                Rain
              </button>

            </div>

          </div>


          {trendItems.length > 0 ? (

            <>

              <div className="trend-summary">

                <div>
                  <span>Now</span>
                  <strong>
                    {trendMetric === 'temperature'
                      ? temperature(
                          trendCurrentValue
                        )
                      : `${Math.round(
                          trendCurrentValue
                        )}%`}
                  </strong>
                </div>

                <div>
                  <span>Low</span>
                  <strong>
                    {trendMetric === 'temperature'
                      ? temperature(
                          trendLowestValue
                        )
                      : `${Math.round(
                          trendLowestValue
                        )}%`}
                  </strong>
                </div>

                <div>
                  <span>High</span>
                  <strong>
                    {trendMetric === 'temperature'
                      ? temperature(
                          trendHighestValue
                        )
                      : `${Math.round(
                          trendHighestValue
                        )}%`}
                  </strong>
                </div>

              </div>


              <div className="trend-chart-wrap">

                <svg
                  className="trend-chart"
                  viewBox={`0 0 ${trendWidth} ${trendHeight}`}
                  role="img"
                  aria-label={`${trendLabel} trend for the next 12 hours`}
                >

                  <defs>
                    <linearGradient
                      id="trendFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopOpacity="0.20"
                      />
                      <stop
                        offset="100%"
                        stopOpacity="0"
                      />
                    </linearGradient>
                  </defs>


                  {[0, 0.5, 1].map(
                    (ratio) => {

                      const y =
                        trendTop +
                        ratio *
                          trendInnerHeight

                      return (
                        <line
                          key={ratio}
                          x1={trendLeft}
                          x2={
                            trendWidth -
                            trendRight
                          }
                          y1={y}
                          y2={y}
                          className="trend-grid-line"
                        />
                      )
                    }
                  )}


                  {trendArea && (
                    <polygon
                      points={trendArea}
                      className="trend-area"
                    />
                  )}


                  {trendPolyline && (
                    <polyline
                      points={trendPolyline}
                      className="trend-line"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}


                  {trendPoints.map(
                    (point, index) => (

                      <g
                        key={`${point.item.time}-${index}`}
                      >

                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={index === 0 ? 5 : 3.5}
                          className="trend-point"
                        />

                        <title>
                          {point.item.time}: {
                            trendMetric === 'temperature'
                              ? temperature(
                                  point.value
                                )
                              : `${Math.round(
                                  point.value
                                )}% rain chance`
                          }
                        </title>

                      </g>
                    )
                  )}


                  {trendItems.map(
                    (item, index) => {

                      const point =
                        trendPoints[index]

                      return (
                        <text
                          key={`label-${item.time}-${index}`}
                          x={point.x}
                          y={
                            trendHeight -
                            10
                          }
                          textAnchor="middle"
                          className="trend-time-label"
                        >
                          {index === 0
                            ? 'Now'
                            : item.time}
                        </text>
                      )
                    }
                  )}

                </svg>

              </div>


              <p className="trend-caption">
                {trendMetric === 'temperature'
                  ? 'Temperature movement through the next 12 hours.'
                  : 'Probability of precipitation through the next 12 hours.'}
              </p>

            </>

          ) : (

            <div className="trend-empty">
              Trend data is unavailable right now.
            </div>

          )}

        </section>


        {/* DETAILS */}

        <section className="section">


          <div className="section-title">

            <h3>
              Weather Details
            </h3>

          </div>


          <div className="details">


            <div className="detail-card">

              <Droplets
                size={22}
              />

              <div>

                <span>
                  Humidity
                </span>

                <strong>

                  {safeNumber(
                    current
                      ?.relative_humidity_2m
                  )}
                  %

                </strong>

              </div>

            </div>


            <div className="detail-card">

              <Wind
                size={22}
              />

              <div>

                <span>
                  Wind
                </span>

                <strong>

                  {windSpeed(
                    current
                      ?.wind_speed_10m
                  )}

                </strong>

              </div>

            </div>


            <div className="detail-card">

              <Eye
                size={22}
              />

              <div>

                <span>
                  Visibility
                </span>

                <strong>

                  {visibility !==
                    null &&
                  visibility !==
                    undefined

                    ? `${(
                        visibility /
                        1000
                      ).toFixed(
                        1
                      )} km`

                    : '--'}

                </strong>

              </div>

            </div>


            <div className="detail-card">

              <Sun
                size={22}
              />

              <div>

                <span>
                  UV Index
                </span>

                <strong>

                  {uvIndex !==
                    null &&
                  uvIndex !==
                    undefined

                    ? Math.round(
                        uvIndex
                      )

                    : '--'}

                </strong>

              </div>

            </div>


            <div className="detail-card precipitation-card">

              <Umbrella
                size={22}
              />

              <div>

                <span>
                  Rain Chance
                </span>

                <strong>

                  {Math.round(
                    currentRainProbability
                  )}%

                </strong>

              </div>

            </div>


            <div className="detail-card precipitation-card">

              <Droplets
                size={22}
              />

              <div>

                <span>
                  Next 3 Hours
                </span>

                <strong>

                  {safeNumber(
                    next3HoursPrecipitation,
                    1
                  )}{' '}
                  mm

                </strong>

              </div>

            </div>

          </div>

        </section>


        {/* AQI */}

        <section className="section air-quality-section">


          <div className="section-title">

            <h3>
              Air Quality
            </h3>

            <span>
              Live conditions
            </span>

          </div>


          {aqiLoading ? (

            <div className="aqi-loading">

              <LoaderCircle
                size={25}
                className="loading-icon"
              />

              <span>
                Loading air quality...
              </span>

            </div>

          ) : airQuality ? (

            <div className="air-quality-card">


              <div className="aqi-main">

                <div className="aqi-icon">

                  <Leaf
                    size={23}
                  />

                </div>


                <div className="aqi-main-info">

                  <span>
                    US AQI
                  </span>


                  <div className="aqi-number-row">

                    <strong>

                      {
                        currentAqi !==
                          null &&
                        currentAqi !==
                          undefined

                          ? Math.round(
                              currentAqi
                            )

                          : '--'}

                    </strong>


                    <span
                      className={`
                        aqi-status
                        ${aqiInfo.className}
                      `}
                    >

                      {
                        aqiInfo.label
                      }

                    </span>

                  </div>


                  <p>

                    {
                      aqiInfo.description
                    }

                  </p>

                </div>

              </div>


              <div className="aqi-meter">

                <div className="aqi-meter-track">

                  <div
                    className={`aqi-meter-fill ${aqiInfo.className}`}
                    style={{
                      width: `${aqiProgress}%`,
                    }}
                  />

                </div>

                <div className="aqi-meter-labels">
                  <span>0</span>
                  <span>50</span>
                  <span>100</span>
                  <span>150</span>
                  <span>200+</span>
                </div>

              </div>


              <div className="aqi-guidance">

                <div className="aqi-guidance-icon">
                  <Leaf
                    size={18}
                    strokeWidth={2}
                  />
                </div>

                <div className="aqi-guidance-content">

                  <strong>
                    {aqiPrimaryPollutant}
                  </strong>

                  <span>
                    {aqiAdvice}
                  </span>

                </div>

              </div>


              <div className="aqi-pollutants">


                <div className="pollutant">

                  <span>
                    PM2.5
                  </span>

                  <strong>

                    {safeNumber(
                      currentPM25,
                      1
                    )}

                  </strong>

                  <small>
                    μg/m³
                  </small>

                </div>


                <div className="pollutant">

                  <span>
                    PM10
                  </span>

                  <strong>

                    {safeNumber(
                      currentPM10,
                      1
                    )}

                  </strong>

                  <small>
                    μg/m³
                  </small>

                </div>


                <div className="pollutant">

                  <span>
                    O₃
                  </span>

                  <strong>

                    {safeNumber(
                      currentOzone,
                      1
                    )}

                  </strong>

                  <small>
                    μg/m³
                  </small>

                </div>


                <div className="pollutant">

                  <span>
                    NO₂
                  </span>

                  <strong>

                    {safeNumber(
                      currentNO2,
                      1
                    )}

                  </strong>

                  <small>
                    μg/m³
                  </small>

                </div>

              </div>

            </div>

          ) : (

            <div className="aqi-unavailable">

              <Leaf
                size={21}
              />

              <span>
                Air quality data unavailable
              </span>

            </div>

          )}

        </section>


        {/* =================================
            WEATHER MAP
            ================================= */}

        <section className="section map-section">


          <div className="section-title">

            <h3>
              Weather Map
            </h3>

            <span>
              Radar playback
            </span>

          </div>


          {weather?.location && (

            <WeatherMap

              latitude={
                weather
                  .location
                  .latitude
              }

              longitude={
                weather
                  .location
                  .longitude
              }

            />

          )}

        </section>


        {/* 7 DAY */}

        <section className="section forecast-section">


          <div className="section-title">

            <h3>
              7-Day Forecast
            </h3>

            <span>
              Next 7 days
            </span>

          </div>


          <div className="daily-forecast">

            {daily?.time?.map(
              (
                date,
                index
              ) => {

                const info =
                  getWeatherInfo(
                    daily
                      .weather_code[
                      index
                    ],
                    true
                  )


                const Icon =
                  info.icon


                return (

                  <div
                    className={`
                      day
                      ${
                        index ===
                        0
                          ? 'today'
                          : ''
                      }
                    `}
                    key={
                      date
                    }
                  >

                    <span>

                      {
                        formatDay(
                          date,
                          index
                        )
                      }

                    </span>


                    <Icon
                      size={23}
                    />


                    <strong>

                      {temperature(
                        daily
                          .temperature_2m_max[
                          index
                        ]
                      )}

                    </strong>


                    <small>

                      {temperature(
                        daily
                          .temperature_2m_min[
                          index
                        ]
                      )}

                    </small>

                  </div>

                )

              }
            )}

          </div>

        </section>


        {/* SUN */}

        <section className="section sun-section">


          <div className="section-title">

            <h3>
              Sun & Daylight
            </h3>

          </div>


          <div className="sun-info">


            <div className="sun-time">

              <Sun
                size={26}
              />

              <div>

                <span>
                  Sunrise
                </span>

                <strong>

                  {daily
                    ? formatTime(
                        daily
                          .sunrise?.[
                          0
                        ]
                      )

                    : '--'}

                </strong>

              </div>

            </div>


            <div className="sun-line">

              <div className="sun-progress"></div>

            </div>


            <div className="sun-time">

              <Moon
                size={26}
              />

              <div>

                <span>
                  Sunset
                </span>

                <strong>

                  {daily
                    ? formatTime(
                        daily
                          .sunset?.[
                          0
                        ]
                      )

                    : '--'}

                </strong>

              </div>

            </div>

          </div>

        </section>

      </div>


      {/* =================================
          SETTINGS
          ================================= */}

      {showSettings && (

        <div
          className="settings-overlay"
          onClick={() =>
            setShowSettings(
              false
            )
          }
        >

          <div
            className="settings-panel"
            onClick={(
              event
            ) =>
              event.stopPropagation()
            }
          >


            <div className="settings-header">

              <div>

                <h2>
                  Settings
                </h2>

                <p>
                  Customize your weather experience
                </p>

              </div>


              <button
                className="settings-close"
                onClick={() =>
                  setShowSettings(
                    false
                  )
                }
              >

                <X
                  size={20}
                />

              </button>

            </div>


            {/* TEMPERATURE */}

            <div className="setting-group">

              <div className="setting-label">

                <div>

                  <strong>
                    Temperature
                  </strong>

                  <span>
                    Choose your temperature unit
                  </span>

                </div>

              </div>


              <div className="setting-options">


                <button
                  className={
                    temperatureUnit ===
                    'C'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setTemperatureUnit(
                      'C'
                    )
                  }
                >

                  <span>
                    Celsius
                  </span>

                  <small>
                    °C
                  </small>


                  {temperatureUnit ===
                    'C' && (
                    <Check
                      size={17}
                    />
                  )}

                </button>


                <button
                  className={
                    temperatureUnit ===
                    'F'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setTemperatureUnit(
                      'F'
                    )
                  }
                >

                  <span>
                    Fahrenheit
                  </span>

                  <small>
                    °F
                  </small>


                  {temperatureUnit ===
                    'F' && (
                    <Check
                      size={17}
                    />
                  )}

                </button>

              </div>

            </div>


            {/* WIND */}

            <div className="setting-group">

              <div className="setting-label">

                <div>

                  <strong>
                    Wind Speed
                  </strong>

                  <span>
                    Choose wind speed unit
                  </span>

                </div>

              </div>


              <div className="setting-options">


                <button
                  className={
                    windUnit ===
                    'kmh'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setWindUnit(
                      'kmh'
                    )
                  }
                >

                  <span>
                    Kilometres per hour
                  </span>

                  <small>
                    km/h
                  </small>


                  {windUnit ===
                    'kmh' && (
                    <Check
                      size={17}
                    />
                  )}

                </button>


                <button
                  className={
                    windUnit ===
                    'mph'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setWindUnit(
                      'mph'
                    )
                  }
                >

                  <span>
                    Miles per hour
                  </span>

                  <small>
                    mph
                  </small>


                  {windUnit ===
                    'mph' && (
                    <Check
                      size={17}
                    />
                  )}

                </button>

              </div>

            </div>


            {/* TIME */}

            <div className="setting-group">

              <div className="setting-label">

                <div>

                  <strong>
                    Time Format
                  </strong>

                  <span>
                    Choose how time is displayed
                  </span>

                </div>

              </div>


              <div className="setting-options">


                <button
                  className={
                    timeFormat ===
                    '12h'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setTimeFormat(
                      '12h'
                    )
                  }
                >

                  <span>
                    12-hour
                  </span>

                  <small>
                    7:30 PM
                  </small>


                  {timeFormat ===
                    '12h' && (
                    <Check
                      size={17}
                    />
                  )}

                </button>


                <button
                  className={
                    timeFormat ===
                    '24h'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setTimeFormat(
                      '24h'
                    )
                  }
                >

                  <span>
                    24-hour
                  </span>

                  <small>
                    19:30
                  </small>


                  {timeFormat ===
                    '24h' && (
                    <Check
                      size={17}
                    />
                  )}

                </button>

              </div>

            </div>


            {/* APPEARANCE */}

            <div className="setting-group">

              <div className="setting-label">

                <div>

                  <strong>
                    Appearance
                  </strong>

                  <span>
                    Choose your interface theme
                  </span>

                </div>

              </div>


              <div className="setting-options">


                <button
                  className={
                    theme ===
                    'dark'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setTheme(
                      'dark'
                    )
                  }
                >

                  <span>
                    Dark
                  </span>

                  <small>
                    🌙
                  </small>


                  {theme ===
                    'dark' && (
                    <Check
                      size={17}
                    />
                  )}

                </button>


                <button
                  className={
                    theme ===
                    'light'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setTheme(
                      'light'
                    )
                  }
                >

                  <span>
                    Light
                  </span>

                  <small>
                    ☀️
                  </small>


                  {theme ===
                    'light' && (
                    <Check
                      size={17}
                    />
                  )}

                </button>

              </div>

            </div>


          </div>

        </div>

      )}

    </main>
  )
}


export default App