function eventDate(event) {
  const date = event.dateISO || event.date;
  return new Date(`${date}T${event.time || '18:00'}:00`);
}

function eventEndDate(event, start) {
  if (event.endDateISO || event.endDate) {
    return new Date(`${event.endDateISO || String(event.endDate).slice(0, 10)}T${event.endTime || event.time || '18:00'}:00`);
  }
  return new Date(start.getTime() + 2 * 60 * 60 * 1000);
}

function calendarDate(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export function addToGoogleCalendar(event) {
  const start = eventDate(event);
  const end = eventEndDate(event, start);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${calendarDate(start)}/${calendarDate(end)}`,
    details: event.description || '',
    location: event.venue ? `${event.venue}, ${event.location || event.city}` : event.location || event.city,
  });
  window.open(`https://calendar.google.com/calendar/render?${params}`, '_blank', 'noopener,noreferrer');
}

export function addToAppleCalendar(event) {
  const start = eventDate(event);
  const end = eventEndDate(event, start);
  const location = event.venue ? `${event.venue}, ${event.location || event.city}` : event.location || event.city;
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TikitiHub//Events//EN', 'BEGIN:VEVENT',
    `UID:${event.id || `${Date.now()}@tikiti-hub`}`,
    `DTSTAMP:${calendarDate(new Date())}`, `DTSTART:${calendarDate(start)}`, `DTEND:${calendarDate(end)}`,
    `SUMMARY:${event.title}`, `LOCATION:${location}`, `DESCRIPTION:${event.description || ''}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  link.download = `${event.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.ics`;
  link.click();
  URL.revokeObjectURL(link.href);
}
