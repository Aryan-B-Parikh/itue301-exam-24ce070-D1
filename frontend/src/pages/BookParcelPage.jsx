import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  // Derived during render (not stored in separate state)
  const numericWeight = Number(weightKg) || 0;
  const estimatedCharge = Math.round(
    (50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1)
  );

  useEffect(() => {
    let active = true;
    async function loadHubs() {
      try {
        const res = await apiClient.get('/hubs');
        const list = res.data?.hubs || res.data?.data || (Array.isArray(res.data) ? res.data : []);
        if (!active) return;
        setHubs(list);
        const firstOperational = list.find((h) => h.isOperational !== false);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        } else if (list.length > 0) {
          setOriginHubId(list[0]._id);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load origin hubs.');
        }
      } finally {
        if (active) {
          setHubsLoading(false);
        }
      }
    }
    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const res = await apiClient.post(
        '/parcels',
        {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const parcel = res.data?.parcel || res.data?.data || res.data;
      setBookedTrackingId(parcel?.trackingId || res.data?.trackingId || '');
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.response?.data?.message || 'Failed to book parcel. Please check your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container narrow">
      <div className="page-header">
        <h1>Book a Parcel</h1>
        <p className="subtitle">Choose an operational origin hub and enter shipment details.</p>
      </div>

      {bookedTrackingId && (
        <div className="alert alert-success" role="status">
          <strong>Parcel booked!</strong> Tracking ID:{' '}
          <span className="mono-highlight">{bookedTrackingId}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-field">
            <label htmlFor="originHub">Origin Hub</label>
            <select
              id="originHub"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading}
              required
            >
              {hubsLoading ? (
                <option value="">Loading hubs...</option>
              ) : hubs.length === 0 ? (
                <option value="">No hubs available</option>
              ) : (
                hubs.map((hub) => (
                  <option
                    key={hub._id}
                    value={hub._id}
                    disabled={hub.isOperational === false}
                  >
                    {hub.name} — {hub.city} ({hub.pincode})
                    {hub.isOperational === false ? ' [Unavailable]' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Bengaluru"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="weightKg">Weight (kg)</label>
              <input
                id="weightKg"
                type="number"
                min="0.1"
                max="30"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="serviceType">Service Type</label>
              <select
                id="serviceType"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard</option>
                <option value="express">Express (1.5x)</option>
              </select>
            </div>
          </div>

          <div className="estimate-banner">
            <span>Estimated charge: ₹{estimatedCharge}</span>
            <span className="estimate-note">
              Base ₹50 + ₹20/kg{serviceType === 'express' ? ' × 1.5 Express' : ''}
            </span>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting || hubsLoading || !originHubId}
          >
            {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
          </button>
        </form>
      </div>
    </section>
  );
}
