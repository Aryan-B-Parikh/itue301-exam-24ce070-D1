const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const errors = [];

  if (!originHubId || typeof originHubId !== 'string' || originHubId.trim() === '') {
    errors.push('originHubId is required.');
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    errors.push('destinationCity must be a non-empty string.');
  }

  if (typeof weightKg !== 'number' || Number.isNaN(weightKg) || !Number.isFinite(weightKg)) {
    errors.push('weightKg must be a valid number.');
  } else if (weightKg < 0.1 || weightKg > 30) {
    errors.push('weightKg must be between 0.1 and 30.');
  }

  if (serviceType !== undefined && !ALLOWED_SERVICE_TYPES.includes(serviceType)) {
    errors.push(`serviceType must be one of: ${ALLOWED_SERVICE_TYPES.join(', ')}.`);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.join(' '),
    });
  }

  next();
};

module.exports = validateParcel;
