// Show notification using regular browser API instead of FCM
export const showNotification = (title, body, data = {}) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/icon-192x192.png', 
        data
      });
    } catch (error) {
      console.log('Failed to show notification:', error);
    }
  }
};

// Handle different notification types - only show UI notifications now
export const handleNotification = (type, data) => {
  switch (type) {
    case 'BOOKING_CONFIRMATION':
      showNotification(
        'Booking Confirmed!',
        `Your ride from ${data.source} to ${data.destination} has been confirmed.`
      );
      break;
    case 'RIDE_UPDATE':
      showNotification(
        'Ride Update',
        `There's an update to your ride on ${new Date(data.dateTime).toLocaleDateString()}`
      );
      break;
    case 'RIDE_CANCELLATION':
      showNotification(
        'Ride Cancelled',
        `The ride from ${data.source} to ${data.destination} has been cancelled.`
      );
      break;
    case 'NEW_MESSAGE':
      showNotification(
        'New Message',
        `New message from ${data.senderName}`
      );
      break;
    default:
      break;
  }
}; 