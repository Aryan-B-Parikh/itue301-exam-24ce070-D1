const parcelEvents = require('../events/parcelEvents');

const simulateSmsNotification = (payload) =>
  new Promise((resolve) => {
    setTimeout(() => {
      resolve(payload);
    }, 2000);
  });

parcelEvents.on('parcel-booked', async (payload) => {
  try {
    const { trackingId, destinationCity, email } = payload || {};
    console.log(
      `[NOTIFY] start | trackingId=${trackingId} | destination=${destinationCity} | email=${email} | timestamp=${new Date().toISOString()}`
    );
    await simulateSmsNotification(payload);
    console.log(
      `[NOTIFY] done  | trackingId=${trackingId} | destination=${destinationCity} | email=${email} | timestamp=${new Date().toISOString()}`
    );
  } catch (err) {
    console.error('[NOTIFY] error | failed to send parcel-booked notification:', err);
  }
});

module.exports = parcelEvents;
