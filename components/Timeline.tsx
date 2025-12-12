import React, { useMemo, useEffect, useRef, useState } from 'react';
import { CalendarEvent } from '../types';

interface TimelineProps {
  events: CalendarEvent[];
  weekDates: Date[]; // The 7 days to display
  onTimeSelect?: (date: string, start: string, end: string) => void;
}

export const Timeline: React.FC<TimelineProps> = ({ events, weekDates, onTimeSelect }) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const [isDragging, setIsDragging] = useState(false);
  const [selectionStart, setSelectionStart] = useState<number | null>(null); 
  const [selectionEnd, setSelectionEnd] = useState<number | null>(null);
  const [selectionColIndex, setSelectionColIndex] = useState<number | null>(null);

  const PIXELS_PER_HOUR = 80; // Slightly smaller height to fit more content
  const SNAP_MINUTES = 15; 

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Scroll to current time on mount
  useEffect(() => {
    if (scrollContainerRef.current) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const targetMinutes = Math.max(0, currentMinutes - 60);
      const PIXELS_PER_MINUTE = PIXELS_PER_HOUR / 60;
      scrollContainerRef.current.scrollTo({ top: targetMinutes * PIXELS_PER_MINUTE, behavior: 'smooth' });
    }
  }, []);

  const minutesToTime = (totalMinutes: number) => {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  const getMinutesFromY = (y: number) => {
    const totalMinutes = (y / PIXELS_PER_HOUR) * 60;
    return Math.round(totalMinutes / SNAP_MINUTES) * SNAP_MINUTES;
  };

  const getColIndexFromX = (x: number, totalWidth: number) => {
    const colWidth = totalWidth / 7;
    const col = Math.floor(x / colWidth);
    return Math.max(0, Math.min(6, col));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!gridRef.current || !onTimeSelect) return;
    
    // Get the bounding rectangle of the grid container
    const rect = gridRef.current.getBoundingClientRect();
    
    // Calculate Y position relative to the grid element directly.
    const yInside = e.clientY - rect.top;
    const relativeX = e.clientX - rect.left;
    
    const startMins = Math.max(0, Math.min(1440, getMinutesFromY(yInside)));
    const colIndex = getColIndexFromX(relativeX, rect.width);
    
    setIsDragging(true);
    setSelectionStart(startMins);
    setSelectionEnd(startMins + SNAP_MINUTES);
    setSelectionColIndex(colIndex);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || selectionStart === null || !gridRef.current) return;
    
    const rect = gridRef.current.getBoundingClientRect();
    const yInside = e.clientY - rect.top;
    
    const currentMins = Math.max(0, Math.min(1440, getMinutesFromY(yInside)));

    if (currentMins > selectionStart) {
      setSelectionEnd(currentMins);
    } else {
       setSelectionEnd(Math.max(selectionStart + SNAP_MINUTES, currentMins));
    }
  };

  const handleMouseUp = () => {
    if (isDragging && selectionStart !== null && selectionEnd !== null && selectionColIndex !== null && onTimeSelect) {
      const start = Math.min(selectionStart, selectionEnd);
      const end = Math.max(selectionStart, selectionEnd);
      const finalEnd = start === end ? end + SNAP_MINUTES : end;
      
      const selectedDateObj = weekDates[selectionColIndex];
      const dateStr = selectedDateObj.toISOString().split('T')[0];

      onTimeSelect(dateStr, minutesToTime(start), minutesToTime(finalEnd));
    }
    setIsDragging(false);
    setSelectionStart(null);
    setSelectionEnd(null);
    setSelectionColIndex(null);
  };

  const getEventStyle = (start: string, end: string) => {
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const duration = endMinutes - startMinutes;
    const pxPerMinute = PIXELS_PER_HOUR / 60;
    return {
      top: `${startMinutes * pxPerMinute}px`,
      height: `${Math.max(duration * pxPerMinute, 24)}px`,
    };
  };

  const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
  const currentTimeTop = (currentMinutes / 60) * PIXELS_PER_HOUR;
  const todayStr = currentTime.toISOString().split('T')[0];

  return (
    <div className="flex flex-col h-full relative select-none">
      
      {/* Week Header */}
      <div className="flex border-b border-slate-200 bg-white z-20 sticky top-0 pr-4"> {/* pr-4 for scrollbar compensation */}
        <div className="w-16 flex-shrink-0 border-r border-slate-100 bg-slate-50/50"></div> {/* Time axis header */}
        <div className="flex-1 grid grid-cols-7 divide-x divide-slate-100">
          {weekDates.map((date, index) => {
            const isToday = date.toISOString().split('T')[0] === todayStr;
            return (
              <div key={index} className={`py-3 text-center flex flex-col items-center justify-center ${isToday ? 'bg-blue-50/50' : ''}`}>
                <span className={`text-[11px] font-bold uppercase tracking-wider mb-0.5 ${isToday ? 'text-blue-600' : 'text-slate-400'}`}>
                    {date.toLocaleDateString('zh-CN', { weekday: 'short' })}
                </span>
                <div className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-bold ${isToday ? 'bg-blue-600 text-white shadow-md shadow-blue-200' : 'text-slate-700'}`}>
                    {date.getDate()}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Scrollable Grid Area */}
      <div 
        ref={scrollContainerRef} 
        className="flex-1 overflow-y-auto relative timeline-scroll"
      >
        <div className="flex min-w-[700px]"> {/* min-w ensure horizontal scroll on mobile */}
          
          {/* Time Labels Column */}
          <div className="w-16 flex-shrink-0 border-r border-slate-100 bg-slate-50/30 sticky left-0 z-10" style={{ height: `${24 * PIXELS_PER_HOUR}px` }}>
            {Array.from({ length: 24 }, (_, i) => i).map((hour) => (
              <div 
                key={hour} 
                className="absolute w-full text-[10px] font-semibold text-slate-400 text-center -mt-2 tabular-nums"
                style={{ top: `${hour * PIXELS_PER_HOUR}px` }}
              >
                {hour.toString().padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* Main Grid Columns */}
          <div 
            ref={gridRef}
            className="flex-1 grid grid-cols-7 relative divide-x divide-slate-100 bg-white" 
            style={{ height: `${24 * PIXELS_PER_HOUR}px` }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {/* Horizontal Hour Lines (Background) */}
            {Array.from({ length: 24 }, (_, i) => i).map((hour) => (
               <div 
                 key={`line-${hour}`}
                 className={`absolute left-0 right-0 h-px pointer-events-none ${hour % 6 === 0 ? 'bg-slate-300' : 'bg-slate-200'}`}
                 style={{ top: `${hour * PIXELS_PER_HOUR}px` }}
               />
            ))}

            {/* Current Time Indicator (Only on Today's column) */}
            {weekDates.map((date, index) => {
                 if (date.toISOString().split('T')[0] !== todayStr) return null;
                 const colWidthPercent = 100/7;
                 return (
                    <div 
                        key="now-indicator"
                        className="absolute z-20 pointer-events-none flex items-center transition-all duration-1000 ease-linear w-[14.28%]"
                        style={{ 
                            top: `${currentTimeTop}px`,
                            left: `${index * colWidthPercent}%`
                        }}
                    >
                        <div className="w-1.5 h-1.5 bg-red-500 rounded-full -ml-[3px] shadow-sm ring-2 ring-white z-20"></div>
                        <div className="flex-1 h-0.5 bg-red-400 opacity-60"></div>
                    </div>
                 );
            })}

            {/* Columns & Events */}
            {weekDates.map((date, colIndex) => {
               const dateStr = date.toISOString().split('T')[0];
               // Filter events for this specific day
               const dayEvents = events.filter(e => e.date === dateStr);

               return (
                 <div key={colIndex} className="relative h-full group">
                    {/* Hover Effect for column */}
                    <div className="absolute inset-0 bg-slate-50 opacity-0 group-hover:opacity-30 transition-opacity pointer-events-none"></div>

                    {/* Render Events */}
                    {dayEvents.map(event => {
                        const style = getEventStyle(event.startTime, event.endTime);
                        return (
                            <div
                                key={event.id}
                                className={`absolute inset-x-1 rounded-md border-l-[3px] shadow-sm text-[10px] overflow-hidden ${event.color} bg-opacity-90 backdrop-blur-sm z-10 hover:z-20 hover:shadow-md transition-all cursor-pointer`}
                                style={style}
                                onMouseDown={(e) => e.stopPropagation()} 
                            >
                                <div className="p-1.5 leading-tight">
                                    <div className="font-bold truncate">{event.title}</div>
                                    <div className="opacity-75 text-[9px] mt-0.5 truncate">{event.startTime}-{event.endTime}</div>
                                </div>
                            </div>
                        );
                    })}

                    {/* Drag Ghost Selection (Only in active column) */}
                    {isDragging && selectionColIndex === colIndex && selectionStart !== null && selectionEnd !== null && (
                         <div 
                            className="absolute inset-x-1 rounded-md bg-blue-500/20 border border-blue-500/50 z-30 pointer-events-none flex items-center justify-center"
                            style={{
                                top: `${selectionStart * (PIXELS_PER_HOUR/60)}px`,
                                height: `${Math.max((selectionEnd - selectionStart), SNAP_MINUTES) * (PIXELS_PER_HOUR/60)}px`
                            }}
                         >
                            <span className="text-blue-700 font-bold text-[10px] bg-white/90 px-2 py-0.5 rounded shadow-sm tabular-nums whitespace-nowrap">
                                {minutesToTime(selectionStart)} - {minutesToTime(selectionEnd)}
                            </span>
                         </div>
                    )}
                 </div>
               );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};