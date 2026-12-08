const STATUS_COLOR_MAP = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const pillColor = STATUS_COLOR_MAP[status] || 'grey';

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div className="parcel-tracking-group">
          <span className="parcel-tracking-label">Tracking ID</span>
          <strong className="parcel-tracking-id">{trackingId}</strong>
        </div>

        <div className="parcel-badges">
          {serviceType === 'express' && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span className={`status-pill status-pill--${pillColor}`}>
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-card-body">
        <div className="parcel-meta">
          <span className="meta-label">Destination</span>
          <span className="meta-value">{destinationCity}</span>
        </div>
        <div className="parcel-meta">
          <span className="meta-label">Weight</span>
          <span className="meta-value">{weightKg} kg</span>
        </div>
        <div className="parcel-meta">
          <span className="meta-label">Service</span>
          <span className="meta-value capitalize">{serviceType}</span>
        </div>
        <div className="parcel-meta">
          <span className="meta-label">Charge</span>
          <span className="meta-value price">₹{charge}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="parcel-card-footer">
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => onCancel?.(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
