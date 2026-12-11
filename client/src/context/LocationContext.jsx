import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

export const CITY_COORDINATES = {
  'delhi': { name: 'Delhi', lat: 28.6139, lng: 77.2090, state: 'Delhi', country: 'India' },
  'mumbai': { name: 'Mumbai', lat: 19.0760, lng: 72.8777, state: 'Maharashtra', country: 'India' },
  'pune': { name: 'Pune', lat: 18.5204, lng: 73.8567, state: 'Maharashtra', country: 'India' },
  'bengaluru': { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, state: 'Karnataka', country: 'India' },
  'bangalore': { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, state: 'Karnataka', country: 'India' },
  'kolhapur': { name: 'Kolhapur', lat: 16.6956, lng: 74.2317, state: 'Maharashtra', country: 'India' },
  'ichalkaranji': { name: 'Ichalkaranji', lat: 16.6917, lng: 74.4608, state: 'Maharashtra', country: 'India' },
  'chennai': { name: 'Chennai', lat: 13.0827, lng: 80.2707, state: 'Tamil Nadu', country: 'India' },
  'kolkata': { name: 'Kolkata', lat: 22.5726, lng: 88.3639, state: 'West Bengal', country: 'India' },
  'hyderabad': { name: 'Hyderabad', lat: 17.3850, lng: 78.4867, state: 'Telangana', country: 'India' },
  'ahmedabad': { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, state: 'Gujarat', country: 'India' },
  'jaipur': { name: 'Jaipur', lat: 26.9124, lng: 75.7873, state: 'Rajasthan', country: 'India' },
  'lucknow': { name: 'Lucknow', lat: 26.8467, lng: 80.9462, state: 'Uttar Pradesh', country: 'India' },
  'patna': { name: 'Patna', lat: 25.5941, lng: 85.1376, state: 'Bihar', country: 'India' },
  'amritsar': { name: 'Amritsar', lat: 31.6340, lng: 74.8723, state: 'Punjab', country: 'India' },
  'bhopal': { name: 'Bhopal', lat: 23.2599, lng: 77.4126, state: 'Madhya Pradesh', country: 'India' },
  'chandigarh': { name: 'Chandigarh', lat: 30.7333, lng: 76.7794, state: 'Chandigarh', country: 'India' },
  'nagpur': { name: 'Nagpur', lat: 21.1458, lng: 79.0882, state: 'Maharashtra', country: 'India' },
  'nashik': { name: 'Nashik', lat: 19.9975, lng: 73.7898, state: 'Maharashtra', country: 'India' },
  'aurangabad': { name: 'Aurangabad', lat: 19.8762, lng: 75.3433, state: 'Maharashtra', country: 'India' },
  'thane': { name: 'Thane', lat: 19.2183, lng: 72.9781, state: 'Maharashtra', country: 'India' },
  'new york': { name: 'New York', lat: 40.7128, lng: -74.0060, state: 'New York', country: 'USA' },
  'london': { name: 'London', lat: 51.5074, lng: -0.1278, state: 'England', country: 'UK' }
};

const LocationContext = createContext();

export function LocationProvider({ children }) {
  const { user } = useAuth();
  const [selectedCity, setSelectedCity] = useState('Delhi');
  const [coordinates, setCoordinates] = useState({ lat: 28.6139, lng: 77.2090 });
  const [isGPS, setIsGPS] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  // Sync with user's saved location preference if logged in
  useEffect(() => {
    if (user && user.preferredLocation && user.preferredLocation.name) {
      const name = user.preferredLocation.name;
      setSelectedCity(name);
      const norm = name.trim().toLowerCase();
      if (CITY_COORDINATES[norm]) {
        setCoordinates({ lat: CITY_COORDINATES[norm].lat, lng: CITY_COORDINATES[norm].lng });
      } else if (user.preferredLocation.latitude && user.preferredLocation.longitude) {
        setCoordinates({
          lat: user.preferredLocation.latitude,
          lng: user.preferredLocation.longitude
        });
      }
    }
  }, [user]);

  const selectCity = (cityName, lat, lng) => {
    const trimmed = cityName.trim();
    setSelectedCity(trimmed);
    setIsGPS(false);
    setGpsError(null);

    if (lat !== undefined && lng !== undefined) {
      setCoordinates({ lat, lng });
    } else {
      const norm = trimmed.toLowerCase();
      if (CITY_COORDINATES[norm]) {
        setCoordinates({ lat: CITY_COORDINATES[norm].lat, lng: CITY_COORDINATES[norm].lng });
      } else {
        // Unknown custom city search - clear coords so backend will geocode accurately
        setCoordinates(null);
      }
    }
  };

  const useBrowserLocation = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }

    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(4));
        const lng = Number(position.coords.longitude.toFixed(4));
        setCoordinates({ lat, lng });
        setSelectedCity('GPS Location');
        setIsGPS(true);
        setGpsLoading(false);
      },
      (error) => {
        setGpsLoading(false);
        setIsGPS(false);
        let msg = 'Failed to detect GPS location.';
        if (error.code === 1) msg = 'Location access was denied. Please select a city manually.';
        else if (error.code === 2) msg = 'Location unavailable. Using selected city.';
        setGpsError(msg);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <LocationContext.Provider
      value={{
        selectedCity,
        coordinates,
        isGPS,
        gpsLoading,
        gpsError,
        selectCity,
        useBrowserLocation
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  return useContext(LocationContext);
}
