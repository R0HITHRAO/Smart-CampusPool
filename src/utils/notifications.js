export const requestBrowserNotificationPermission = async () => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }
  if (Notification.permission === 'denied') {
    return false;
  }

  try {
    return (await Notification.requestPermission()) === 'granted';
  } catch (error) {
    console.error('Failed to request notification permission:', error);
    return false;
  }
};

export const showNotification = (title, body, data = {}) => {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return false;
  }

  try {
    new Notification(title, {
      body,
      icon: '/icon-192x192.png',
      data,
    });
    return true;
  } catch (error) {
    console.error('Failed to show notification:', error);
    return false;
  }
};

export const handleNotification = (type, data) => {
  switch (type) {
    case 'BOOKING_CONFIRMATION':
      return showNotification(
        'Booking Confirmed!',
        `Your ride from ${data.source} to ${data.destination} has been confirmed.`
      );
    case 'RIDE_UPDATE':
      return showNotification(
        'Ride Update',
        `There's an update to your ride on ${new Date(data.dateTime).toLocaleDateString()}`
      );
    case 'RIDE_CANCELLATION':
      return showNotification(
        'Ride Cancelled',
        `The ride from ${data.source} to ${data.destination} has been cancelled.`
      );
    case 'NEW_MESSAGE':
      return showNotification(
        'New Message',
        `New message from ${data.senderName}`
      );
    default:
      return false;
  }
}; 