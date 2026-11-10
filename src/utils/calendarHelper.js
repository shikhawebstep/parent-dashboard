/**
 * Calendar Helper to download .ics event or open in Google Calendar directly without prompt modals
 */

function normalizeDate(rawDate) {
  if (!rawDate) return new Date();
  if (rawDate instanceof Date && !isNaN(rawDate.getTime())) return rawDate;
  if (typeof rawDate === 'object') {
    if (rawDate.fullDate) {
      const d = new Date(rawDate.fullDate);
      if (!isNaN(d.getTime())) return d;
    }
    if (rawDate.date) {
      const d = new Date(rawDate.date);
      if (!isNaN(d.getTime())) return d;
    }
    if (rawDate.year && rawDate.month && rawDate.dayOfMonth) {
      const d = new Date(`${rawDate.year}-${rawDate.month}-${rawDate.dayOfMonth}`);
      if (!isNaN(d.getTime())) return d;
    }
  }
  if (typeof rawDate === 'string') {
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) return d;
    // Try YYYY-MM-DD or DD-MM-YYYY
    const parts = rawDate.split(/[-/]/);
    if (parts.length === 3) {
      const parsed = new Date(parts[0].length === 4 ? `${parts[0]}-${parts[1]}-${parts[2]}` : `${parts[2]}-${parts[1]}-${parts[0]}`);
      if (!isNaN(parsed.getTime())) return parsed;
    }
  }
  return new Date();
}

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
  const d = new Date(baseDate || Date.now());
  if (!timeStr || typeof timeStr !== 'string') {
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

  const start = new Date(d);
  start.setHours(startHM.h, startHM.m, 0, 0);

  const end = new Date(d);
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
  const safeTitle = String(title || 'Samba Soccer Session');
  const safeDesc = String(description || 'Your Samba Soccer session booking');
  const safeLocation = String(location || '');
  const validBase = normalizeDate(date);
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
    `SUMMARY:${safeTitle.replace(/[,;]/g, ' ')}`,
    `DESCRIPTION:${safeDesc.replace(/\n/g, '\\n').replace(/[,;]/g, ' ')}`,
    `LOCATION:${safeLocation.replace(/[,;]/g, ' ')}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${safeTitle.replace(/\s+/g, '_')}.ics`);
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
  const safeTitle = String(title || 'Samba Soccer Session');
  const safeDesc = String(description || 'Your Samba Soccer session booking');
  const safeLocation = String(location || '');
  const validBase = normalizeDate(date);
  const { start, end } = parseTime(time, validBase);

  const startIso = formatICSDate(start);
  const endIso = formatICSDate(end);

  const gCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    safeTitle
  )}&dates=${startIso}/${endIso}&details=${encodeURIComponent(
    safeDesc
  )}&location=${encodeURIComponent(safeLocation)}`;

  window.open(gCalUrl, '_blank', 'noopener,noreferrer');
}

export function addToCalendar(eventDetails) {
  // Directly download .ics calendar file without any prompt/Swal modal
  // (.ics is the universal standard recognized by Apple Calendar, Outlook, and Google Calendar)
  if (eventDetails?.provider === 'google') {
    openGoogleCalendar(eventDetails);
  } else {
    downloadICS(eventDetails);
  }
}
