import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Dumbbell,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  CompletedWorkoutLog,
  ProgressionState,
  RpeFeedback,
  UserAthleteProfile,
  WorkoutItem,
} from '../types/atlas';
import { EXERCISE_MAP } from '../data/kettlebellExercises';
import {
  parseBaseReps,
  recommendWeightForExercise,
} from '../data/progressionEngine';
import { KettlebellMotionStage } from './KettlebellMotionStage';

interface RoomWorkoutPlayerModalProps {
  open: boolean;
  titleTr: string;
  items: WorkoutItem[];
  profile: UserAthleteProfile;
  progression: ProgressionState;
  onClose: () => void;
  onCompleteWorkout: (rpe: RpeFeedback, durationMin: number) => CompletedWorkoutLog;
}

type PlayerMode = 'guided_sets' | 'emom' | 'tabata';
type StageState = 'work' | 'rest' | 'finished';

interface GuidedStep {
  itemIdx: number;
  exerciseId: string;
  setNumber: number;
  totalSets: number;
  repsLabel: string;
}

function playRoomTone(freq: number, durationMs: number, volume: number, enabled: boolean): void {
  if (!enabled) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
    setTimeout(() => void ctx.close().catch(() => undefined), durationMs + 150);
  } catch {
    // ignore Web Audio restriction
  }
}

export const RoomWorkoutPlayerModal: React.FC<RoomWorkoutPlayerModalProps> = ({
  open,
  titleTr,
  items,
  profile,
  progression,
  onClose,
  onCompleteWorkout,
}) => {
  const [mode, setMode] = useState<PlayerMode>('guided_sets');
  const [stage, setStage] = useState<StageState>('work');
  const [stepIndex, setStepIndex] = useState(0);
  const [running, setRunning] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [elapsedTotalSec, setElapsedTotalSec] = useState(0);
  const [emomRound, setEmomRound] = useState(1);

  const [savedLog, setSavedLog] = useState<CompletedWorkoutLog | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const guidedSteps = useMemo<GuidedStep[]>(() => {
    const steps: GuidedStep[] = [];
    items.forEach((it, itemIdx) => {
      for (let s = 1; s <= it.sets; s++) {
        steps.push({
          itemIdx,
          exerciseId: it.exerciseId,
          setNumber: s,
          totalSets: it.sets,
          repsLabel: it.repsLabel,
        });
      }
    });
    return steps;
  }, [items]);

  // Reset state cleanly whenever opened
  useEffect(() => {
    if (!open) return;
    setMode('guided_sets');
    setStage('work');
    setStepIndex(0);
    setRunning(true);
    setSecondsLeft(45);
    setElapsedTotalSec(0);
    setEmomRound(1);
    setSavedLog(null);
    playRoomTone(784, 240, 0.16, soundOn);
  }, [open]);

  // Keep screen awake during room workout
  useEffect(() => {
    if (!open) return;
    const acquireWakeLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock) {
          wakeLockRef.current = await nav.wakeLock.request('screen');
        }
      } catch {
        // Native Android FLAG_KEEP_SCREEN_ON also backs this up
      }
    };
    void acquireWakeLock();
    const onVis = () => {
      if (document.visibilityState === 'visible') void acquireWakeLock();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      void wakeLockRef.current?.release().catch(() => undefined);
      wakeLockRef.current = null;
    };
  }, [open]);

  // Main Timer Loop
  useEffect(() => {
    if (!open || !running || stage === 'finished') return;

    const id = setInterval(() => {
      setElapsedTotalSec((e) => e + 1);
      setSecondsLeft((prev) => {
        if (prev <= 4 && prev > 1) {
          playRoomTone(660, 110, 0.12, soundOn);
        }
        if (prev <= 1) {
          if (mode === 'guided_sets') {
            if (stage === 'work') {
              // Work timer ended -> auto enter rest or keep ready? Enter rest smoothly!
              playRoomTone(523, 220, 0.15, soundOn);
              if (stepIndex >= guidedSteps.length - 1) {
                setStage('finished');
                playRoomTone(987, 360, 0.18, soundOn);
                return 0;
              }
              setStage('rest');
              return 45;
            } else {
              // Rest ended -> next set
              playRoomTone(880, 260, 0.18, soundOn);
              setStepIndex((idx) => idx + 1);
              setStage('work');
              return 45;
            }
          }

          if (mode === 'emom') {
            playRoomTone(880, 280, 0.18, soundOn);
            setEmomRound((r) => r + 1);
            return 60;
          }

          // Tabata
          if (stage === 'work') {
            playRoomTone(523, 200, 0.14, soundOn);
            setStage('rest');
            return 10;
          } else {
            playRoomTone(880, 260, 0.18, soundOn);
            setEmomRound((r) => r + 1);
            setStage('work');
            return 20;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [open, running, stage, mode, stepIndex, guidedSteps.length, soundOn]);

  if (!open) return null;

  const activeGuided = guidedSteps[stepIndex] ?? guidedSteps[0];
  const nextGuided = guidedSteps[stepIndex + 1] ?? null;

  const activeExerciseId =
    mode === 'guided_sets'
      ? activeGuided?.exerciseId
      : items.length > 0
        ? items[(emomRound - 1) % items.length].exerciseId
        : undefined;

  const activeExercise = activeExerciseId ? EXERCISE_MAP.get(activeExerciseId) : undefined;
  const nextExercise = nextGuided ? EXERCISE_MAP.get(nextGuided.exerciseId) : undefined;

  const recWeight = activeExercise
    ? recommendWeightForExercise(activeExercise, profile)
    : { kg: 16, labelTr: '16 kg Kettlebell' };

  const repBonus = activeExercise ? (progression.exerciseRepBonus[activeExercise.id] ?? 0) : 0;

  const handleFinishSet = () => {
    if (stepIndex >= guidedSteps.length - 1) {
      playRoomTone(987, 360, 0.18, soundOn);
      setStage('finished');
      return;
    }
    playRoomTone(523, 220, 0.14, soundOn);
    setStage('rest');
    setSecondsLeft(45);
  };

  const handleSkipRest = () => {
    if (mode === 'guided_sets') {
      playRoomTone(880, 250, 0.18, soundOn);
      setStepIndex((i) => Math.min(guidedSteps.length - 1, i + 1));
      setStage('work');
      setSecondsLeft(45);
    }
  };

  const switchMode = (nextMode: PlayerMode) => {
    setMode(nextMode);
    setStage('work');
    setRunning(true);
    if (nextMode === 'emom') {
      setEmomRound(1);
      setSecondsLeft(60);
    } else if (nextMode === 'tabata') {
      setEmomRound(1);
      setSecondsLeft(20);
    } else {
      setStepIndex(0);
      setSecondsLeft(45);
    }
  };

  const estimatedCompletedMin = Math.max(5, Math.round(elapsedTotalSec / 60) || profile.preferredDurationMin);

  const handleSubmitRpe = (rpe: RpeFeedback) => {
    const log = onCompleteWorkout(rpe, estimatedCompletedMin);
    setSavedLog(log);
  };

  const progressPct =
    mode === 'guided_sets' && guidedSteps.length > 0
      ? Math.round(((stepIndex + (stage === 'rest' ? 0.5 : 0)) / guidedSteps.length) * 100)
      : Math.min(100, emomRound * 10);

  return (
    <div className="fixed inset-0 z-50 bg-[#050811] text-slate-100 flex flex-col safe-pt safe-pb overflow-hidden">
      {/* Top Room Header */}
      <div className="px-4 py-2.5 border-b border-slate-800/90 bg-slate-950/95 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse shrink-0" />
            <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
              {titleTr}
            </h2>
          </div>
          <div className="text-[11px] text-slate-400">
            Ekran Uyanık Tutuluyor · 2 Metre Oda Görünürlüğü
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setSoundOn((s) => !s)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            aria-label="Ses"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-orange-400" /> : <VolumeX className="w-4 h-4" />}
          </button>
          {stage !== 'finished' && (
            <button
              onClick={() => setStage('finished')}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
            >
              Bitir
            </button>
          )}
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mode Switcher + Progress Bar */}
      {stage !== 'finished' && (
        <div className="px-4 py-2 bg-slate-950/80 border-b border-slate-800/70 space-y-2 shrink-0">
          <div className="grid grid-cols-3 gap-1.5 max-w-xl mx-auto">
            {[
              { id: 'guided_sets' as PlayerMode, label: 'Rehberli Setler' },
              { id: 'emom' as PlayerMode, label: 'EMOM (60sn)' },
              { id: 'tabata' as PlayerMode, label: 'Tabata (20/10)' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => switchMode(m.id)}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition ${
                  mode === m.id
                    ? 'bg-orange-500 text-slate-950 border-orange-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden max-w-3xl mx-auto">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {items.length === 0 ? (
          <div className="max-w-md mx-auto mt-12 p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
            <Dumbbell className="w-10 h-10 text-orange-400 mx-auto" />
            <div className="text-base font-bold text-white">Programında Henüz Hareket Yok</div>
            <p className="text-xs text-slate-400">
              Oda Programı sekmesinden 1 tıkla akıllı program üret veya beğendiğin hareketleri ekle.
            </p>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-orange-500 text-slate-950 font-bold text-xs"
            >
              Programa Dön
            </button>
          </div>
        ) : stage === 'finished' ? (
          <div className="max-w-xl mx-auto my-4 p-5 rounded-3xl bg-gradient-to-b from-slate-900 to-slate-950 border border-emerald-500/40 shadow-2xl space-y-5">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mx-auto">
                <Trophy className="w-9 h-9 text-amber-400" />
              </div>
              <h3 className="text-2xl font-black text-white">
                Oda Antrenmanı Tamamlandı!
              </h3>
              <p className="text-xs text-slate-300">
                Bugün vücudunu ve sinir sistemini güçlendirdin. Şimdi zorluk hissini seç, Koç Viktor bir sonraki seansını ayarlasın:
              </p>
            </div>

            {!savedLog ? (
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-center text-orange-400">
                  Bu Antrenman Nasıl Hissettirdi? (RPE)
                </div>
                <button
                  onClick={() => handleSubmitRpe('easy')}
                  className="w-full p-3.5 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-left transition"
                >
                  <div className="text-sm font-extrabold text-emerald-300">
                    ⚡ Kolaydı (+2 Tekrar Yükselt)
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Bir sonraki seansa otomatik +2 tekrar kademeli yükleme (progressive overload) uygula.
                  </div>
                </button>
                <button
                  onClick={() => handleSubmitRpe('ideal')}
                  className="w-full p-3.5 rounded-2xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/40 text-left transition"
                >
                  <div className="text-sm font-extrabold text-orange-300">
                    🎯 Tam Kararında (İdeal)
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Formun temizdi ve hedef kası tam hissettin — bu seviyeyi pekiştir.
                  </div>
                </button>
                <button
                  onClick={() => handleSubmitRpe('hard')}
                  className="w-full p-3.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-left transition"
                >
                  <div className="text-sm font-extrabold text-rose-300">
                    🔥 Çok Zorladı (Toparlanmaya Odaklan)
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Kilo sabit kalsın, bir sonraki seansta dinlenme ve nefes kalitesine odaklan.
                  </div>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Demir Tonajı</div>
                    <div className="text-xl font-black text-orange-400">
                      {savedLog.totalVolumeKg.toLocaleString('tr-TR')} kg
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Tamamlanan</div>
                    <div className="text-xl font-black text-white">
                      {savedLog.totalSets} Set
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Kazanılan</div>
                    <div className="text-xl font-black text-emerald-400">
                      +{120 + savedLog.totalSets * 15} XP
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-100 leading-relaxed flex gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
                  <span>{savedLog.progressionNoteTr}</span>
                </div>

                <button
                  onClick={onClose}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-black text-sm"
                >
                  Stüdyoya Dön
                </button>
              </div>
            )}
          </div>
        ) : stage === 'rest' ? (
          /* REST / RECOVERY SCREEN */
          <div className="max-w-2xl mx-auto flex flex-col items-center justify-center text-center space-y-5 py-4">
            <span className="px-4 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-xs font-extrabold uppercase tracking-wider">
              Dinlenme &amp; Burundan Toparlanma
            </span>

            <div className="text-7xl sm:text-8xl font-black font-mono tracking-tight text-cyan-300">
              {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
              {String(secondsLeft % 60).padStart(2, '0')}
            </div>

            <div className="p-3.5 rounded-2xl bg-cyan-950/35 border border-cyan-500/30 max-w-md flex items-center gap-3 text-left">
              <Wind className="w-6 h-6 text-cyan-300 shrink-0" />
              <div className="text-xs text-cyan-100">
                <strong className="block text-cyan-300">Nefes Koçu:</strong>
                Burundan 4 sn derin nefes al, kaburgaları indirerek ağızdan 6 sn yavaşça boşalt. Kalp ritmin düşsün.
              </div>
            </div>

            {nextExercise && nextGuided && (
              <div className="w-full max-w-md p-4 rounded-2xl bg-slate-900 border border-slate-800 text-left space-y-1">
                <div className="text-[10px] font-bold uppercase text-orange-400">
                  Sıradaki Set ({nextGuided.setNumber}/{nextGuided.totalSets})
                </div>
                <div className="text-base font-extrabold text-white">
                  {nextExercise.nameTr}
                </div>
                <div className="text-xs text-slate-300">
                  {recommendWeightForExercise(nextExercise, profile).labelTr} ·{' '}
                  {nextGuided.repsLabel}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 w-full max-w-md">
              <button
                onClick={() => setSecondsLeft((s) => s + 15)}
                className="py-3.5 rounded-2xl bg-slate-900 border border-slate-700 text-slate-200 font-bold text-sm"
              >
                +15 sn Dinlen
              </button>
              <button
                onClick={handleSkipRest}
                className="py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5"
              >
                <SkipForward className="w-4 h-4" />
                Hemen Başla
              </button>
            </div>
          </div>
        ) : (
          /* WORK / ACTIVE EXERCISE SCREEN (2-Meter Readable!) */
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left / Top: Giant Timer + Target Info + Big Sweat-Proof CTA */}
            <div className="lg:col-span-6 space-y-3.5">
              <div className="p-4 rounded-3xl bg-gradient-to-b from-slate-900 to-slate-950 border border-orange-500/35 space-y-3 shadow-2xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-orange-500/20 border border-orange-500/40 text-orange-300 text-xs font-extrabold uppercase">
                    {mode === 'guided_sets' && activeGuided
                      ? `Set ${activeGuided.setNumber} / ${activeGuided.totalSets}`
                      : mode === 'emom'
                        ? `EMOM Tur ${emomRound}`
                        : `Tabata Tur ${emomRound}`}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold flex items-center gap-1">
                    <Dumbbell className="w-3.5 h-3.5" />
                    {recWeight.labelTr}
                  </span>
                </div>

                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-white leading-tight">
                    {activeExercise?.nameTr}
                  </h3>
                  <div className="text-sm font-bold text-orange-300 mt-1">
                    Hedef:{' '}
                    {mode === 'guided_sets' && activeGuided
                      ? activeGuided.repsLabel
                      : `${parseBaseReps(items[0]?.repsLabel ?? '12')} tekrar / tur`}
                    {repBonus > 0 && mode === 'guided_sets' && !activeGuided?.repsLabel.includes('Progresyon')
                      ? ` (+${repBonus})`
                      : ''}
                  </div>
                </div>

                {/* Giant 2-meter Readable Countdown */}
                <div className="py-3 rounded-2xl bg-slate-950/90 border border-slate-800/90 text-center">
                  <div className="text-6xl sm:text-7xl font-black font-mono tracking-tight text-white">
                    {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                    {String(secondsLeft % 60).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-center gap-1">
                    <Timer className="w-3.5 h-3.5 text-orange-400" />
                    Tempo / Set Süresi
                  </div>
                </div>

                {/* Big Sweat-Proof Buttons */}
                {mode === 'guided_sets' && (
                  <button
                    onClick={handleFinishSet}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-base flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 active:scale-[0.99] transition"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    SETİ BİTİRDİM — DİNLENMEYE GEÇ
                  </button>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setRunning((r) => !r)}
                    className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {running ? 'Duraklat' : 'Devam'}
                  </button>
                  <button
                    onClick={() => setSecondsLeft((s) => s + 15)}
                    className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
                  >
                    +15 sn Ekle
                  </button>
                  <button
                    onClick={() => switchMode(mode)}
                    className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Başa Al
                  </button>
                </div>
              </div>

              {/* Pro Form Reminder */}
              {activeExercise && (
                <div className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-1.5">
                  <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-400" />
                    Oda Form Hatırlatıcısı
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {activeExercise.proTip}
                  </p>
                </div>
              )}
            </div>

            {/* Right / Bottom: Live 3D Form Demonstrator */}
            {activeExercise && (
              <div className="lg:col-span-6">
                <KettlebellMotionStage exercise={activeExercise} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
