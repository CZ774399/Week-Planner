import React, { useState, useEffect, useMemo } from 'react';
import { EventWizard } from './components/EventWizard';
import { Timeline } from './components/Timeline';
import { CalendarEvent } from './types';
import { analyzeSchedule } from './services/geminiService';
import { Calendar, BrainCircuit, Info, ChevronLeft, ChevronRight } from 'lucide-react';

const App: React.FC = () => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  // Store the "Base Date" for the week view (usually the start of the week)
  const [weekOffset, setWeekOffset] = useState(0);
  // The specific date selected for creating an event
  const [selectedDateForm, setSelectedDateForm] = useState(new Date().toISOString().split('T')[0]);
  const [aiAdvice, setAiAdvice] = useState<string>('');
  
  const [prefillTime, setPrefillTime] = useState<{start: string, end: string} | null>(null);

  // Calculate the 7 days of the current view
  const weekDates = useMemo(() => {
    const dates: Date[] = [];
    const now = new Date();
    // Adjust to get Monday of the current week based on offset
    const currentDay = now.getDay(); // 0 is Sunday
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(now);
    monday.setDate(now.getDate() + distanceToMonday + (weekOffset * 7));

    for (let i = 0; i < 7; i++) {
      const day = new Date(monday);
      day.setDate(monday.getDate() + i);
      dates.push(day);
    }
    return dates;
  }, [weekOffset]);

  const addEvent = (newEvent: Omit<CalendarEvent, 'id'>) => {
    const event: CalendarEvent = {
      ...newEvent,
      id: crypto.randomUUID(),
    };
    setEvents((prev) => [...prev, event]);
    setPrefillTime(null);
  };

  const handleTimeSelect = (date: string, start: string, end: string) => {
    setSelectedDateForm(date);
    setPrefillTime({ start, end });
  };

  const handleWeekChange = (direction: 'prev' | 'next') => {
    setWeekOffset(prev => direction === 'next' ? prev + 1 : prev - 1);
  };

  const handleToday = () => {
    setWeekOffset(0);
    setSelectedDateForm(new Date().toISOString().split('T')[0]);
  };

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (events.length > 0) {
        // Only analyze events for the currently viewed week
        const startStr = weekDates[0].toISOString().split('T')[0];
        const endStr = weekDates[6].toISOString().split('T')[0];
        const weekEvents = events.filter(e => e.date >= startStr && e.date <= endStr);
        
        if (weekEvents.length > 0) {
            const advice = await analyzeSchedule(weekEvents);
            setAiAdvice(advice);
        }
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [events, weekDates]);

  // Format header date range
  const dateRangeString = `${weekDates[0].toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })} - ${weekDates[6].toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}`;

  return (
    <div className="h-screen w-full flex flex-col bg-[#F8FAFC] text-slate-800">
      {/* Header */}
      <header className="flex-none bg-white/80 backdrop-blur-sm border-b border-slate-200 px-8 py-4 flex items-center justify-between z-30 sticky top-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="bg-slate-900 p-2 rounded-lg text-white shadow-lg shadow-slate-200">
                <Calendar size={20} strokeWidth={2.5} />
            </div>
            <div>
                <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-none">Smart Planner</h1>
            </div>
          </div>

          {/* Week Navigation */}
          <div className="flex items-center gap-2 bg-slate-100/50 p-1 rounded-lg border border-slate-200">
            <button onClick={() => handleWeekChange('prev')} className="p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-slate-500 hover:text-slate-800">
                <ChevronLeft size={18} />
            </button>
            <button onClick={handleToday} className="px-3 py-1 text-xs font-bold text-slate-600 hover:bg-white hover:shadow-sm rounded-md transition-all">
                今天
            </button>
            <button onClick={() => handleWeekChange('next')} className="p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-slate-500 hover:text-slate-800">
                <ChevronRight size={18} />
            </button>
          </div>
          <span className="text-sm font-semibold text-slate-500 tabular-nums">{dateRangeString}</span>
        </div>
        
        {aiAdvice && (
          <div className="hidden lg:flex items-center gap-3 bg-white border border-violet-100 shadow-sm shadow-violet-100/50 px-4 py-2 rounded-full animate-fadeIn transition-all hover:shadow-md max-w-md">
            <BrainCircuit size={16} className="text-violet-600 shrink-0" />
            <p className="text-xs text-slate-600 font-medium leading-relaxed truncate">"{aiAdvice}"</p>
          </div>
        )}
      </header>

      {/* Main Content Grid */}
      <main className="flex-1 overflow-hidden p-6 max-w-[1600px] mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-full">
          
          {/* Left Column: Input */}
          <div className="md:col-span-3 lg:col-span-3 flex flex-col h-full gap-6">
            <div className="flex-none h-auto min-h-[420px]">
              <EventWizard 
                onAddEvent={addEvent} 
                selectedDate={selectedDateForm}
                prefillTime={prefillTime}
              />
            </div>
            
            {/* Helper Info */}
            <div className="bg-white/60 rounded-2xl p-5 border border-slate-200/60 hidden md:block flex-none shadow-sm">
              <div className="flex items-start gap-3">
                <Info className="text-blue-500 shrink-0 mt-0.5" size={18} />
                <div className="text-sm text-slate-600 leading-relaxed">
                  <p className="font-bold text-slate-800 mb-2">使用提示</p>
                  <ul className="space-y-2 opacity-90 text-[12px]">
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                        在任意一天的列中<b>拖拽</b>选择时间
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-violet-400"></span>
                        左侧表单会自动切换到您选择的日期
                      </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Timeline visualization */}
          <div className="md:col-span-9 lg:col-span-9 h-full min-h-0 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <Timeline 
                events={events} 
                onTimeSelect={handleTimeSelect} 
                weekDates={weekDates}
            />
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;