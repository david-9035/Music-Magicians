import React from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useMetronomeEngine, clampBpm } from '@/hooks/useMetronomeEngine';
import BeatVisualizer from '@/components/metronome/BeatVisualizer';
import { SUBDIVISIONS } from '@/lib/timeSignatures';
import { ArrowLeft, Play, Pause, Plus, Minus, Hand, Check, AlertCircle } from 'lucide-react';

export default function MetronomeFull() {
  const navigate = useNavigate();
  const eng = useMetronomeEngine();
  const {
    bpm, setBpm, changeBpm, editingBpm, setEditingBpm,
    topNumber, bottomNumber, subdivision, setSubdivision,
    grouping, changeGrouping, cycleBeatAccent, playing, toggle, currentPulse,
    plan, currentTs, isValid, groupingOptions, isCompound,
    handleTopChange, handleBottomChange, handleTap,
  } = eng;

  const helperText = isCompound
    ? 'Compound — main beats with triplet subdivisions'
    : groupingOptions
      ? 'Irregular metre — choose a grouping'
      : 'Tap a beat to cycle: Grey → Blue → Purple';

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-sky-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 flex flex-col text-navy">
      <div className="px-5 pt-6 pb-2 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-slate-500 hover:text-navy transition tap-highlight-none">
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Back</span>
        </button>
        <span className="font-display font-bold text-sm text-brand-purple">Metronome</span>
      </div>

      <div className="px-5 mt-4">
        <BeatVisualizer
          plan={plan}
          currentPulse={currentPulse}
          playing={playing}
          fullScreen
          grouping={grouping}
          groupingOptions={groupingOptions}
          onChangeGrouping={changeGrouping}
          onCycleAccent={cycleBeatAccent}
        />
        <p className="text-center text-slate-400 text-xs mt-3">{helperText}</p>
        <p className="text-center text-slate-400 text-[11px] mt-1">
          Beat: {plan.beatUnitLabel}{isCompound ? ` · Sub: ${plan.subLabel}` : ''}
        </p>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-5">
        <div className="text-center">
          {editingBpm ? (
            <input
              type="number" min={40} max={240} value={bpm} autoFocus
              onChange={(e) => setBpm(clampBpm(e.target.value))}
              onBlur={() => setEditingBpm(false)}
              onKeyDown={(e) => { if (e.key === 'Enter') setEditingBpm(false); }}
              className="font-display text-7xl sm:text-8xl font-extrabold tabular-nums text-center bg-transparent outline-none w-56 border-b-4 border-brand-purple/30"
            />
          ) : (
            <button
              onClick={() => setEditingBpm(true)}
              className="font-display text-7xl sm:text-8xl font-extrabold tabular-nums leading-none cursor-text"
            >
              {bpm}
            </button>
          )}
          <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mt-2">BPM · tap to type</p>
        </div>

        <div className="flex items-center gap-4 mt-8">
          <button
            onClick={() => changeBpm(-1)}
            className="w-16 h-16 rounded-full bg-white border-2 border-slate-200 hover:border-brand-purple hover:text-brand-purple flex items-center justify-center active:scale-90 transition tap-highlight-none shadow-sm"
          >
            <Minus className="w-7 h-7" />
          </button>
          <button
            onClick={toggle} disabled={!isValid}
            className={cn(
              'w-24 h-24 rounded-full flex items-center justify-center active:scale-95 transition tap-highlight-none shadow-xl',
              playing ? 'bg-brand-pink shadow-brand-pink/40' : 'bg-brand-green shadow-brand-green/40',
              !isValid && 'opacity-40 cursor-not-allowed'
            )}
          >
            {playing ? <Pause className="w-10 h-10 fill-current text-white" /> : <Play className="w-10 h-10 fill-current text-white ml-1" />}
          </button>
          <button
            onClick={() => changeBpm(1)}
            className="w-16 h-16 rounded-full bg-white border-2 border-slate-200 hover:border-brand-purple hover:text-brand-purple flex items-center justify-center active:scale-90 transition tap-highlight-none shadow-sm"
          >
            <Plus className="w-7 h-7" />
          </button>
        </div>

        <button
          onClick={handleTap}
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border-2 border-slate-200 hover:border-brand-blue hover:text-brand-blue text-slate-600 font-semibold text-sm transition active:scale-95 tap-highlight-none"
        >
          <Hand className="w-5 h-5" /> Tap tempo
        </button>
      </div>

      <div className="px-5 pb-4">
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">Time Signature</p>
        <div className="flex items-center justify-center gap-3 sm:gap-5">
          <div className="flex flex-col items-center gap-1">
            <button onClick={() => handleTopChange(1)} className="w-10 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center active:scale-90 transition tap-highlight-none">
              <Plus className="w-4 h-4 text-slate-500" />
            </button>
            <div className="font-display text-5xl font-extrabold text-navy tabular-nums w-16 text-center">{topNumber}</div>
            <button onClick={() => handleTopChange(-1)} className="w-10 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center active:scale-90 transition tap-highlight-none">
              <Minus className="w-4 h-4 text-slate-500" />
            </button>
          </div>
          <span className="font-display text-5xl font-extrabold text-slate-300">/</span>
          <div className="flex flex-col items-center gap-1">
            <button onClick={() => handleBottomChange(1)} className="w-10 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center active:scale-90 transition tap-highlight-none">
              <Plus className="w-4 h-4 text-slate-500" />
            </button>
            <div className="font-display text-5xl font-extrabold text-navy tabular-nums w-16 text-center">{bottomNumber}</div>
            <button onClick={() => handleBottomChange(-1)} className="w-10 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center active:scale-90 transition tap-highlight-none">
              <Minus className="w-4 h-4 text-slate-500" />
            </button>
          </div>
          <div className="ml-2 min-w-[100px]">
            {isValid ? (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-green/15 px-3 py-1.5">
                <Check className="w-4 h-4 text-brand-green" />
                <span className="text-xs font-bold text-brand-green">
                  {currentTs.notation ? `${currentTs.display} (${currentTs.notation})` : currentTs.display}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span className="text-xs font-bold text-amber-700">Not recognised</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-5 pb-8 safe-bottom">
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">
          Subdivision{isCompound ? ' (compound uses natural 3 per beat)' : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          {SUBDIVISIONS.map((sub) => (
            <button
              key={sub.value}
              onClick={() => setSubdivision(sub.value)}
              disabled={isCompound}
              className={cn(
                'flex-1 min-w-[80px] px-3 py-3 rounded-xl font-bold text-sm transition active:scale-95 tap-highlight-none',
                subdivision === sub.value ? 'bg-brand-blue text-white shadow-md' : 'bg-white border border-slate-200 text-slate-500 hover:border-brand-blue',
                isCompound && 'opacity-50 cursor-not-allowed'
              )}
            >
              {sub.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}