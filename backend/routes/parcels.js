const express = require('express');
const mongoose = require('mongoose');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const generateTrackingId = () => {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SP${Date.now()}${randomDigits}`;
};

router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId).lean();
    if (!hub || hub.isOperational !== true) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub does not exist or is not operational.',
      });
    }

    const resolvedServiceType = serviceType || 'standard';
    const charge = Math.round(
      (50 + 20 * weightKg) * (resolvedServiceType === 'express' ? 1.5 : 1)
    );

    const parcel = await Parcel.create({
      trackingId: generateTrackingId(),
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType: resolvedServiceType,
      charge,
      status: 'booked',
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : undefined,
    });

    return res.status(201).json({
      success: true,
      parcel,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .lean();

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/cancel', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only parcels with status "booked" can be cancelled.',
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body;
    const { id } = req.params;
    const parcel = mongoose.isValidObjectId(id)
      ? await Parcel.findById(id)
      : await Parcel.findOne({ trackingId: id });
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    const newIndex = STATUS_FLOW.indexOf(nextStatus);

    if (currentIndex === -1 || newIndex === -1 || newIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message:
          'Invalid status transition. Status must advance one step forward in: booked -> in-transit -> out-for-delivery -> delivered.',
      });
    }

    parcel.status = nextStatus;
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
