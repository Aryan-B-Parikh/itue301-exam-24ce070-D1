import { useEffect, useState } from 'react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AgentPanel() {
  const { token } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiClient
      .get('/hubs')
      .then((res) => {
        const list = res.data?.hubs || res.data?.data || (Array.isArray(res.data) ? res.data : []);
        if (active) setHubs(list);
      })
      .catch(() => {
        // Non-blocking in agent panel
      });
    return () => {
      active = false;
    };
  }, []);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    try {
      const res = await apiClient.patch(
        `/parcels/${parcelId.trim()}/status`,
        { status: nextStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data?.parcel || res.data?.data || res.data;
      setFeedback(`Updated parcel status to "${updated?.status || nextStatus}".`);
      setParcelId('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update parcel status.');
    }
  };

  const handleToggleHub = async (hubId) => {
    setFeedback('');
    setError('');
    try {
      const res = await apiClient.patch(
        `/hubs/${hubId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data?.hub || res.data?.data || res.data;
      setHubs((prev) =>
        prev.map((h) => (h._id === hubId ? { ...h, ...updated } : h))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update hub status.');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Agent Operations Panel</h1>
        <p className="subtitle">
          Advance parcel delivery statuses and manage hub operational availability.
        </p>
      </div>

      {feedback && (
        <div className="alert alert-success" role="status">
          {feedback}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="agent-grid">
        <div className="card">
          <h2>Parcel Status Updates</h2>
          <p className="subtitle">
            Advance a parcel strictly forward: booked → in-transit → out-for-delivery → delivered.
          </p>
          <form onSubmit={handleStatusUpdate} className="form-stack">
            <div className="form-field">
              <label htmlFor="parcelId">Parcel ID or Tracking ID</label>
              <input
                id="parcelId"
                type="text"
                value={parcelId}
                onChange={(e) => setParcelId(e.target.value)}
                placeholder="Enter Parcel _id or Tracking ID"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="nextStatus">Next Status</label>
              <select
                id="nextStatus"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
              >
                <option value="in-transit">in-transit</option>
                <option value="out-for-delivery">out-for-delivery</option>
                <option value="delivered">delivered</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary">
              Advance Status
            </button>
          </form>
        </div>

        <div className="card">
          <h2>Hub Operational Controls</h2>
          <p className="subtitle">Toggle hub availability (invalidates hubs cache).</p>
          {hubs.length === 0 ? (
            <p className="subtitle">No hubs loaded.</p>
          ) : (
            <ul className="hub-list">
              {hubs.map((hub) => (
                <li key={hub._id} className="hub-item">
                  <div>
                    <strong>{hub.name}</strong>
                    <div className="subtitle">
                      {hub.city} · {hub.pincode}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn ${hub.isOperational ? 'btn-ghost' : 'btn-primary'}`}
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    {hub.isOperational ? 'Operational (Disable)' : 'Offline (Enable)'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
