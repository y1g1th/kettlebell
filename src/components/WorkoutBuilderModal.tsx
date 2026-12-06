import React, { useEffect, useState } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Trash2,
  Sparkles,
  Timer,
  Flame,
  Plus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BodyZone, KettlebellExercise, WorkoutItem } from '../types/atlas';
import { EXERCISE_MAP, KETTLEBELL_EXERCISES } from '../data/kettlebellExercises';
import { MUSCLE_GROUP_MAP } from '../data/muscleGroups';

interface WorkoutBuilderModalProps {
  open: boolean;
  onClose: () => void;
  items: WorkoutItem[];
  onUpdateItems: (next: WorkoutItem[]) => void;
  onPreviewExercise: (ex: KettlebellExercise) => void;
  onShowVolumeHeatmap: () => void;
}

type TimerProtocol = 'emom' | 'tabata' | 'classic';

const TEMPLATES: Array<{
  id: string;
  name: string;
  desc: string;
  items: WorkoutItem[];
}> = [
  {
    id: 'simple_sinister',
    name: 'Pavel Simple & Sinister',
    desc: '100 Tek El Swing + 10 Turkish Get-Up — Klasik kuvvet ve dayanıklılık',
    items: [
      { exerciseId: 'kb_single_arm_swing', sets: 10, repsLabel: '10/set (toplam 100)' },
      { exerciseId: 'kb_turkish_getup', sets: 5, repsLabel: '1 sağ + 1 sol' },
      { exerciseId: 'kb_halo', sets: 3, repsLabel: '8/yön (ısınma)' },
    ],
  },
  {
    id: 'posterior_fire',
    name: 'Arka Zincir Ateşi (15 Dk)',
    desc: 'Kalça, hamstring ve sırt duruşunu güçlendiren yüksek etkili akış',
    items: [
      { exerciseId: 'kb_two_hand_swing', sets: 5, repsLabel: '15 tekrar' },
      { exerciseId: 'kb_single_leg_rdl', sets: 4, repsLabel: '8/bacak' },
      { exerciseId: 'kb_gorilla_row', sets: 4, repsLabel: '10/kol' },
      { exerciseId: 'kb_glute_bridge', sets: 3, repsLabel: '15 tekrar' },
    ],
  },
  {
    id: 'armor_full',
    name: 'Tam Vücut Demir Zırh',
    desc: 'İtiş, çekiş, squat ve ağır taşıma ile dengeli tüm vücut hipertrofisi',
    items: [
      { exerciseId: 'kb_clean_and_press', sets: 5, repsLabel: '5/kol' },
      { exerciseId: 'kb_double_front_squat', sets: 4, repsLabel: '8 tekrar' },
      { exerciseId: 'kb_single_arm_row', sets: 4, repsLabel: '10/kol' },
      { exerciseId: 'kb_floor_press', sets: 4, repsLabel: '10 tekrar' },
      { exerciseId: 'kb_farmers_suitcase_carry', sets: 4, repsLabel: '35m yürüyüş' },
    ],
  },
  {
    id: 'core_shoulder',
    name: 'Core & Omuz Zırhı',
    desc: 'Anti-rotasyon, rotator manşet ve derin karın stabilite programı',
    items: [
      { exerciseId: 'kb_halo', sets: 3, repsLabel: '8/yön' },
      { exerciseId: 'kb_windmill', sets: 4, repsLabel: '5/taraf' },
      { exerciseId: 'kb_bottoms_up_press', sets: 4, repsLabel: '5/kol' },
      { exerciseId: 'kb_dead_bug_press', sets: 4, repsLabel: '10 tekrar' },
    ],
  },
];

function playBeep(freq: number, durationMs: number, enabled: boolean): void {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Ignore audio context restrictions if not user-gestured
  }
}

export const WorkoutBuilderModal: React.FC<WorkoutBuilderModalProps> = ({
  open,
  onClose,
  items,
  onUpdateItems,
  onPreviewExercise,
  onShowVolumeHeatmap,
}) => {
  const [protocol, setProtocol] = useState<TimerProtocol>('emom');
  const [timerRunning, setTimerRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [round, setRound] = useState(1);
  const [isWorkPhase, setIsWorkPhase] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(60);

  const resetTimerForProtocol = (p: TimerProtocol) => {
    setTimerRunning(false);
    setRound(1);
    setIsWorkPhase(true);
    setSecondsLeft(p === 'emom' ? 60 : p === 'tabata' ? 20 : 45);
  };

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 4 && prev > 1) {
          playBeep(660, 120, soundOn);
        }
        if (prev <= 1) {
          playBeep(980, 320, soundOn);
          if (protocol === 'emom') {
            setRound((r) => r + 1);
            return 60;
          }
          if (protocol === 'tabata') {
            setIsWorkPhase((w) => {
              const nextWork = !w;
              if (nextWork) setRound((r) => r + 1);
              return nextWork;
            });
            return isWorkPhase ? 10 : 20;
          }
          setIsWorkPhase((w) => {
            const nextWork = !w;
            if (nextWork) setRound((r) => r + 1);
            return nextWork;
          });
          return isWorkPhase ? 60 : 45;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, protocol, isWorkPhase, soundOn]);

  if (!open) return null;

  // Compute Zone Coverage
  const zoneScores: Record<Exclude<BodyZone, 'all'>, number> = {
    posterior_chain: 0,
    lower_body: 0,
    upper_push: 0,
    back_grip: 0,
    core: 0,
  };

  for (const item of items) {
    const ex = EXERCISE_MAP.get(item.exerciseId);
    if (!ex) continue;
    for (const act of ex.muscleActivation) {
      const grp = MUSCLE_GROUP_MAP.get(act.groupId);
      if (!grp) continue;
      zoneScores[grp.zone] += item.sets * (act.emgPercent / 100);
    }
  }

  const maxZoneScore = Math.max(1, ...Object.values(zoneScores));
  const zoneLabels: Array<{ id: Exclude<BodyZone, 'all'>; label: string; suggestId: string }> = [
    { id: 'posterior_chain', label: 'Arka Zincir', suggestId: 'kb_two_hand_swing' },
    { id: 'lower_body', label: 'Alt Gövde', suggestId: 'kb_goblet_squat' },
    { id: 'upper_push', label: 'Üst İtiş & Omuz', suggestId: 'kb_military_press' },
    { id: 'back_grip', label: 'Sırt & Kavrama', suggestId: 'kb_gorilla_row' },
    { id: 'core', label: 'Merkez / Core', suggestId: 'kb_windmill' },
  ];

  const weakestZone = zoneLabels.reduce((min, cur) =>
    zoneScores[cur.id] < zoneScores[min.id] ? cur : min
  );

  const currentTimerExercise =
    items.length > 0
      ? EXERCISE_MAP.get(items[(round - 1) % items.length].exerciseId)
      : null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-400" />
              Kettlebell Antrenman Oluşturucu &amp; Canlı EMOM / Tabata Sayacı
            </h2>
            <p className="text-xs text-slate-400">
              Hazır program seç veya kendi listeni oluştur — tüm vücut kas kapsamını canlı gör
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onShowVolumeHeatmap();
                onClose();
              }}
              className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition"
            >
              3B Hacim Haritasında Gör
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Grid */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Templates + My Workout List (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Quick Templates */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Tek Tık Hazır Kettlebell Şablonları
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => onUpdateItems(tpl.items)}
                    className="text-left p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-orange-500/40 transition"
                  >
                    <div className="text-xs font-bold text-orange-300">{tpl.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                      {tpl.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Active Workout List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Aktif Antrenman Listem ({items.length} Hareket)
                </span>
                {items.length > 0 && (
                  <button
                    onClick={() => onUpdateItems([])}
                    className="text-[11px] text-rose-400 hover:text-rose-300"
                  >
                    Listeyi Temizle
                  </button>
                )}
              </div>

              {items.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-400">
                  Listen boş. Yukarıdan hazır bir şablon seçebilir veya ana ekrandaki hareketlerden &ldquo;Programa Ekle&rdquo;ye tıklayabilirsin.
                </div>
              ) : (
                <div className="space-y-2">
                  {items.map((item, idx) => {
                    const ex = EXERCISE_MAP.get(item.exerciseId);
                    if (!ex) return null;
                    return (
                      <div
                        key={item.exerciseId}
                        className="p-3 rounded-xl bg-slate-900/75 border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <button
                            onClick={() => {
                              onPreviewExercise(ex);
                              onClose();
                            }}
                            className="text-xs font-bold text-white hover:text-orange-400 text-left truncate block"
                          >
                            {idx + 1}. {ex.nameTr}
                          </button>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {ex.category} · {item.repsLabel}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center rounded-lg bg-slate-950 border border-slate-800 text-xs">
                            <button
                              onClick={() => {
                                const next = items.map((it) =>
                                  it.exerciseId === item.exerciseId
                                    ? { ...it, sets: Math.max(1, it.sets - 1) }
                                    : it
                                );
                                onUpdateItems(next);
                              }}
                              className="px-2 py-1 text-slate-300 hover:text-white"
                            >
                              -
                            </button>
                            <span className="px-2 font-bold text-orange-300">
                              {item.sets} Set
                            </span>
                            <button
                              onClick={() => {
                                const next = items.map((it) =>
                                  it.exerciseId === item.exerciseId
                                    ? { ...it, sets: it.sets + 1 }
                                    : it
                                );
                                onUpdateItems(next);
                              }}
                              className="px-2 py-1 text-slate-300 hover:text-white"
                            >
                              +
                            </button>
                          </div>
                          <button
                            onClick={() =>
                              onUpdateItems(
                                items.filter((it) => it.exerciseId !== item.exerciseId)
                              )
                            }
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Muscle Coverage Bar Chart */}
            <div className="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  Canlı Kas Bölgesi Kapsama Dengesi
                </span>
                {items.length > 0 && zoneScores[weakestZone.id] < maxZoneScore * 0.45 && (
                  <button
                    onClick={() => {
                      const already = items.some((i) => i.exerciseId === weakestZone.suggestId);
                      if (!already) {
                        const sug = KETTLEBELL_EXERCISES.find(
                          (e) => e.id === weakestZone.suggestId
                        );
                        if (sug) {
                          onUpdateItems([
                            ...items,
                            { exerciseId: sug.id, sets: 4, repsLabel: sug.setsReps.hypertrophy },
                          ]);
                        }
                      }
                    }}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold hover:bg-cyan-500/25"
                  >
                    <Plus className="w-3 h-3" />
                    Eksik ({weakestZone.label}) Tamamla
                  </button>
                )}
              </div>

              <div className="grid grid-cols-5 gap-2">
                {zoneLabels.map((z) => {
                  const pct =
                    items.length === 0
                      ? 0
                      : Math.min(100, Math.round((zoneScores[z.id] / maxZoneScore) * 100));
                  return (
                    <div key={z.id} className="space-y-1">
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-orange-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-300 font-semibold truncate">
                        {z.label}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">%{pct}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Live EMOM / Tabata Timer (5 cols) */}
          <div className="lg:col-span-5">
            <div className="p-4 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 space-y-4 sticky top-0">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                  <Timer className="w-4 h-4 text-orange-400" />
                  Canlı Antrenman Kronometresi
                </span>
                <button
                  onClick={() => setSoundOn((s) => !s)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                  title={soundOn ? 'Sesli Uyarı Açık' : 'Ses Kapalı'}
                >
                  {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              </div>

              {/* Protocol Switcher */}
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'emom' as TimerProtocol, label: 'EMOM (60sn)' },
                  { id: 'tabata' as TimerProtocol, label: 'Tabata (20/10)' },
                  { id: 'classic' as TimerProtocol, label: 'Set (45/60)' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setProtocol(p.id);
                      resetTimerForProtocol(p.id);
                    }}
                    className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition ${
                      protocol === p.id
                        ? 'bg-orange-500 text-slate-950 border-orange-400'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Countdown Dial */}
              <div className="py-6 rounded-2xl bg-slate-950/90 border border-slate-800/90 flex flex-col items-center justify-center text-center">
                <span
                  className={`px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2 ${
                    isWorkPhase
                      ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                      : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  }`}
                >
                  {protocol === 'emom'
                    ? `Tur ${round} · Dakika Başlangıcı`
                    : isWorkPhase
                      ? `Tur ${round} · ÇALIŞ!`
                      : `Tur ${round} · DİNLEN`}
                </span>
                <div className="text-6xl font-black font-mono tracking-tight text-white">
                  {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                  {String(secondsLeft % 60).padStart(2, '0')}
                </div>
                {currentTimerExercise && (
                  <div className="mt-3 px-3 text-xs font-semibold text-amber-300">
                    Sıradaki: {currentTimerExercise.nameTr}
                  </div>
                )}
              </div>

              {/* Start / Pause / Reset */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (!timerRunning) playBeep(880, 180, soundOn);
                    setTimerRunning((r) => !r);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
                >
                  {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {timerRunning ? 'Duraklat' : 'Zamanlayıcıyı Başlat'}
                </button>
                <button
                  onClick={() => resetTimerForProtocol(protocol)}
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                  title="Sıfırla"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-[11px] text-slate-400 flex gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  EMOM modunda her dakika başında gong çalar; hedef tekrarını bitirdiğinde dakikanın kalanında dinlenirsin.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
