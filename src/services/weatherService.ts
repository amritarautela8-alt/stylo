import type { WeatherData } from '@/types/types';

const WEATHER_API_URL = 'https://api-integrations.appmedo.com/app-879kt2prrkld/api-rY7J6E5obXeL/data/2.5/weather';
const API_KEY = 'ee78c39e8ee2f4843ec15b1507c93b55';

export const getCurrentWeather = async (lat: number, lon: number): Promise<WeatherData | null> => {
  try {
    const url = `${WEATHER_API_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Weather API request failed');
    }

    const data = await response.json();

    return {
      temp: Math.round(data.main.temp),
      feelsLike: Math.round(data.main.feels_like),
      description: data.weather[0].description,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      icon: data.weather[0].icon
    };
  } catch (error) {
    console.error('Error fetching weather:', error);
    return null;
  }
};

export const getUserLocation = (): Promise<{ lat: number; lon: number }> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude
        });
      },
      (error) => {
        reject(error);
      }
    );
  });
};

export const checkOutfitWeatherSuitability = (
  categories: string[],
  weather: WeatherData
): { suitable: boolean; recommendation: string } => {
  const temp = weather.temp;
  const hasOuterwear = categories.includes('outerwear');
  const hasDress = categories.includes('dress');
  
  if (temp < 10) {
    if (!hasOuterwear) {
      return {
        suitable: false,
        recommendation: 'It\'s quite cold outside. Consider adding a jacket or coat to stay warm.'
      };
    }
    return {
      suitable: true,
      recommendation: 'Perfect for cold weather! Your outfit includes appropriate layers.'
    };
  }
  
  if (temp > 25) {
    if (hasOuterwear) {
      return {
        suitable: false,
        recommendation: 'It\'s quite warm outside. You might want to skip the outerwear to stay comfortable.'
      };
    }
    return {
      suitable: true,
      recommendation: 'Great choice for warm weather! Light and comfortable.'
    };
  }
  
  return {
    suitable: true,
    recommendation: 'Your outfit is well-suited for the current weather conditions.'
  };
};
