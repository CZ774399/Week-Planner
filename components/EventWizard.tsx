import React, { useState, useEffect } from 'react';
import { CalendarEvent, EVENT_COLORS, AiParseResult } from '../types';
import { Plus, ArrowRight, Clock, Check, Sparkles, Loader2, CalendarPlus, Calendar as CalendarIcon } from 'lucide-react';
import { parseNaturalLanguageEvent } from '../services/geminiService';

interface EventWizardProps {
  onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  selectedDate: string;
  prefillTime?: { start: string; end: string } | null;
}

export const EventWizard: React.FC<EventWizardProps> = ({ onAddEvent, selectedDate, prefillTime }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [smartInput, setSmartInput] = useState('');
  const [showSmartInput, setShowSmartInput] = useState(false);

  useEffect(() => {
    if (prefillTime) {
      setStartTime(prefillTime.start);
      setEndTime(prefillTime.end);
      setShowSmartInput(false);
      const titleInput = document.getElementById('event-title-input');
      if (titleInput) titleInput.focus();
    }
  }, [prefillTime]);

  useEffect(() => {
    if (step === 2 && !startTime) {
      const now = new Date();
      const currentHour = now.getHours();
      const formatTime = (h: number) => `${h.toString().padStart(2, '0')}:00`;
      setStartTime(formatTime(currentHour));
      setEndTime(formatTime(currentHour + 1));
    }
  }, [step, startTime]);

  const handleNext = () => {
    if (title.trim()) setStep(2);
  };

  const handleSmartParse = async () => {
    if (!smartInput.trim()) return;
    setIsAiLoading(true);
    try {
      const result = await parseNaturalLanguageEvent(smartInput);
      if (result) {
        setTitle(result.title);
        setStartTime(result.startTime);
        setEndTime(result.endTime);
        setStep(2); 
        setShowSmartInput(false);
      }
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !startTime || !endTime) return;
    const color = EVENT_COLORS[Math.floor(Math.random() * EVENT_COLORS.length)];
    onAddEvent({
      title,
      startTime,
      endTime,
      date: selectedDate,
      color,
    });
    setTitle('');
    setStartTime('');
    setEndTime('');
    setStep(1);
    setSmartInput('');
  };

  // Format the selected date for display
  const dateDisplay = new Date(selectedDate).toLocaleDateString('zh-CN', { weekday: 'long', month: 'numeric', day: 'numeric' });

  return (
    <div className="bg-white rounded-3xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-slate-100 overflow-hidden flex flex-col h-full transition-all">
      <div className="bg-white px-6 py-5 border-b border-slate-50 flex justify-between items-center">
        <h2 className="font-bold text-slate-800 flex items-center gap-2.5 text-[15px] tracking-tight">
          <div className="bg-blue-50 text-blue-600 p-1.5 rounded-lg">
            <CalendarPlus size={16} strokeWidth={2.5} />
          </div>
          {step === 1 ? '新建事件' : '确认时间'}
        </h2>
        <button 
          onClick={() => setShowSmartInput(!showSmartInput)}
          className={`text-[11px] font-bold tracking-wide flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all border ${
            showSmartInput 
              ? 'bg-slate-100 text-slate-600 border-slate-200' 
              : 'bg-violet-50 text-violet-700 border-violet-100 hover:bg-violet-100'
          }`}
        >
          <Sparkles size={12} strokeWidth={2.5} />
          {showSmartInput ? '切换普通' : 'AI 智能填入'}
        </button>
      </div>

      <div className="p-6 md:p-8 flex-1 flex flex-col justify-center">
        {showSmartInput ? (
          <div className="space-y-5 animate-fadeIn">
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              描述你的计划
            </label>
            <textarea
              value={smartInput}
              onChange={(e) => setSmartInput(e.target.value)}
              placeholder="例如：周五下午3点和产品经理开会一小时..."
              className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-violet-400 focus:ring-4 focus:ring-violet-50 outline-none text-slate-700 resize-none h-40 text-base leading-relaxed transition-all placeholder:text-slate-400"
            />
            <button
              onClick={handleSmartParse}
              disabled={isAiLoading || !smartInput.trim()}
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold text-sm tracking-wide transition-all flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-slate-200"
            >
              {isAiLoading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
              智能解析
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Step Indicators */}
            <div className="flex items-center gap-2 mb-6 px-1">
              <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step >= 1 ? 'bg-blue-500' : 'bg-slate-100'}`} />
              <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step >= 2 ? 'bg-blue-500' : 'bg-slate-100'}`} />
            </div>

            {/* Date Context Indicator */}
            <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-500">
                    <CalendarIcon size={14} />
                    <span className="text-xs font-semibold uppercase tracking-wider">当前日期</span>
                </div>
                <span className="text-sm font-bold text-slate-800">{dateDisplay}</span>
            </div>

            {step === 1 && (
              <div className="space-y-5 animate-slideIn">
                <div className="flex justify-between items-center">
                    <label className="block text-base font-bold text-slate-800 tracking-tight">
                    第一步：我要做什么？
                    </label>
                    {prefillTime && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-md animate-pulse">
                            时间已锁定
                        </span>
                    )}
                </div>
                
                <input
                  id="event-title-input"
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例如：阅读书籍、健身..."
                  className="w-full p-5 text-lg font-medium rounded-2xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none text-slate-900 placeholder:text-slate-400 transition-all"
                  onKeyDown={(e) => e.key === 'Enter' && handleNext()}
                />
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={!title.trim()}
                  className="w-full py-4 mt-2 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-semibold text-[15px] tracking-wide transition-all flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-200 hover:shadow-blue-300 hover:-translate-y-0.5"
                >
                  下一步 <ArrowRight size={18} strokeWidth={2.5} />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6 animate-slideIn">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">准备添加</span>
                  <div className="flex justify-between items-center">
                    <h3 className="text-base font-bold text-slate-800 line-clamp-1 mr-2">
                        {title}
                    </h3>
                    <button 
                        type="button" 
                        onClick={() => setStep(1)} 
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
                    >
                        修改
                    </button>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <label className="block text-base font-bold text-slate-800 tracking-tight">
                    第二步：具体时间？
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">开始</span>
                      <div className="relative group">
                        <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={16} />
                        <input
                          type="time"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                          className="w-full pl-10 pr-3 py-3.5 rounded-xl border border-slate-200 bg-slate-50/30 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none font-semibold text-slate-700 transition-all text-sm"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">结束</span>
                      <div className="relative group">
                        <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={16} />
                        <input
                          type="time"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                          className="w-full pl-10 pr-3 py-3.5 rounded-xl border border-slate-200 bg-slate-50/30 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none font-semibold text-slate-700 transition-all text-sm"
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-semibold text-[15px] tracking-wide transition-all flex justify-center items-center gap-2 shadow-xl shadow-slate-200 hover:-translate-y-0.5"
                >
                  <Check size={18} strokeWidth={3} />
                  确认插入
                </button>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
};