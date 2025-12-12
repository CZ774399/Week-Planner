export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  color: string;
  description?: string;
}

export interface AiParseResult {
  title: string;
  startTime: string;
  endTime: string;
  date?: string; // Optional, defaults to current if not found
}

// Pre-defined soft colors for events
export const EVENT_COLORS = [
  'bg-blue-100 text-blue-700 border-blue-300',
  'bg-emerald-100 text-emerald-700 border-emerald-300',
  'bg-violet-100 text-violet-700 border-violet-300',
  'bg-amber-100 text-amber-700 border-amber-300',
  'bg-rose-100 text-rose-700 border-rose-300',
  'bg-cyan-100 text-cyan-700 border-cyan-300',
];
