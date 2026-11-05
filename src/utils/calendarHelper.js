/**
 * Calendar Helper to download .ics event or open in Google Calendar
 */

function formatICSDate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  const y = date.getUTCFullYear();
  const m = pad(date.getUTCMonth() + 1);
  const d = pad(date.getUTCDate());
  const h = pad(date.getUTCHours());
  const min = pad(date.getUTCMinutes());
  const s = pad(date.getUTCSeconds());
  return `${y}${m}${d}T${h}${min}${s}Z`;
}

function parseTime(timeStr, baseDate) {
  if (!timeStr) {
    const d = new Date(baseDate || Date.now());
    d.setHours(10, 0, 0, 0);
    const end = new Date(d.getTime() + 60 * 60 * 1000);
    return { start: d, end };
  }

  // Example "10:00am - 11:00am" or "10:00 - 11:00" or "4:00pm"
  const clean = timeStr.toLowerCase().replace(/–/g, '-');
  const parts = clean.split('-').map((s) => s.trim());

  const parseHourMin = (str) => {
    const match = str.match(/(\d+)(?::(\d+))?\s*(am|pm)?/);
    if (!match) return { h: 10, m: 0 };
    let h = parseInt(match[1], 10);
    const m = match[2] ? parseInt(match[2], 10) : 0;
    const meridian = match[3];
    if (meridian === 'pm' && h < 12) h += 12;
    if (meridian === 'am' && h === 12) h = 0;
    return { h, m };
  };

  const startHM = parseHourMin(parts[0]);
  const endHM = parts[1] ? parseHourMin(parts[1]) : { h: startHM.h + 1, m: startHM.m };

  const start = new Date(baseDate || Date.now());
  start.setHours(startHM.h, startHM.m, 0, 0);

  const end = new Date(baseDate || Date.now());
  end.setHours(endHM.h, endHM.m, 0, 0);

  if (end <= start) {
    end.setTime(start.getTime() + 60 * 60 * 1000);
  }

  return { start, end };
}

export function downloadICS({
  title = 'Samba Soccer Session',
  description = 'Your Samba Soccer session booking',
  location = '',
  date,
  time
}) {
  const baseDate = date ? new Date(date) : new Date();
  const validBase = isNaN(baseDate.getTime()) ? new Date() : baseDate;
  const { start, end } = parseTime(time, validBase);

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Samba Connect//Booking Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@sambasoccerschools.com`,
    `DTSTAMP:${formatICSDate(new Date())}`,
    `DTSTART:${formatICSDate(start)}`,
    `DTEND:${formatICSDate(end)}`,
    `SUMMARY:${title.replace(/[,;]/g, ' ')}`,
    `DESCRIPTION:${description.replace(/\n/g, '\\n').replace(/[,;]/g, ' ')}`,
    `LOCATION:${location.replace(/[,;]/g, ' ')}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${title.replace(/\s+/g, '_')}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export function openGoogleCalendar({
  title = 'Samba Soccer Session',
  description = 'Your Samba Soccer session booking',
  location = '',
  date,
  time
}) {
  const baseDate = date ? new Date(date) : new Date();
  const validBase = isNaN(baseDate.getTime()) ? new Date() : baseDate;
  const { start, end } = parseTime(time, validBase);

  const startIso = formatICSDate(start);
  const endIso = formatICSDate(end);

  const gCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    title
  )}&dates=${startIso}/${endIso}&details=${encodeURIComponent(
    description
  )}&location=${encodeURIComponent(location)}`;

  window.open(gCalUrl, '_blank', 'noopener,noreferrer');
}

export function addToCalendar(eventDetails) {
  // Downloads .ics for universal device support
  downloadICS(eventDetails);
}
