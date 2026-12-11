import React, { useState } from 'react';
import { MapPin, Navigation, Compass, AlertCircle } from 'lucide-react';
import { useLocation } from '../context/LocationContext';

const POPULAR_CITIES = [
  'Delhi', 'Mumbai', 'Pune', 'Bengaluru', 'Kolhapur', 'Ichalkaranji',
  'Nagpur', 'Nashik', 'Thane', 'Aurangabad',
  'Chennai', 'Kolkata', 'Hyderabad', 'Ahmedabad',
  'Jaipur', 'Lucknow', 'Patna', 'Amritsar', 'Bhopal', 'Chandigarh'
];

export default function LocationBar() {
  const { selectedCity, coordinates, isGPS, gpsLoading, gpsError, selectCity, useBrowserLocation } = useLocation();
  const [searchInput, setSearchInput] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      selectCity(searchInput.trim());
      setSearchInput('');
    }
  };

  return (
    <div className="glass-card" style={{ padding: '1rem 1.5rem', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        {/* Active Location Display */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: isGPS ? 'rgba(16, 185, 129, 0.15)' : 'rgba(56, 189, 248, 0.15)',
            border: isGPS ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(56, 189, 248, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isGPS ? '#34d399' : '#38bdf8'
          }}>
            {isGPS ? <Compass size={20} /> : <MapPin size={20} />}
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Monitoring Location
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '1.15rem' }}>
                {selectedCity}
              </span>
              {coordinates && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'rgba(255, 255, 255, 0.05)', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>
                  {coordinates.lat?.toFixed(2)}°N, {coordinates.lng?.toFixed(2)}°E
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls: GPS Button + City Selector + Search */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem', flex: '1 1 auto', justifyContent: 'flex-end', minWidth: 0 }}>
          {/* Use My Location GPS Button */}
          <button
            onClick={useBrowserLocation}
            disabled={gpsLoading}
            className="btn-secondary"
            style={{ padding: '0.55rem 0.95rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
          >
            <Navigation size={15} color="#34d399" className={gpsLoading ? 'animate-spin' : ''} />
            <span>{gpsLoading ? 'Detecting GPS...' : 'Use My Location'}</span>
          </button>

          {/* Quick City Dropdown */}
          <select
            value={POPULAR_CITIES.includes(selectedCity) ? selectedCity : ''}
            onChange={(e) => {
              if (e.target.value) selectCity(e.target.value);
            }}
            className="form-select"
            style={{ width: 'auto', minWidth: '140px', maxWidth: '100%', padding: '0.55rem 0.9rem', fontSize: '0.85rem' }}
          >
            <option value="" disabled>Select City...</option>
            {POPULAR_CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.4rem', flex: '1 1 220px', maxWidth: '280px', minWidth: 0 }}>
            <input
              type="text"
              placeholder="Search any global city..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="form-input"
              style={{ flex: 1, minWidth: 0, padding: '0.55rem 0.85rem', fontSize: '0.85rem' }}
            />
            <button type="submit" className="btn-primary" style={{ padding: '0.55rem 0.85rem', fontSize: '0.85rem', flexShrink: 0 }}>
              Search
            </button>
          </form>
        </div>
      </div>

      {gpsError && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', fontSize: '0.825rem', color: '#f87171' }}>
          <AlertCircle size={15} />
          <span>{gpsError}</span>
        </div>
      )}
    </div>
  );
}
