import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Dumbbell,
  Flame,
  Sparkles,
  TrendingUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  MuscleGroupId,
  ProgressionState,
} from '../types/atlas';
import {
  COUNCIL_CONSENSUS_SUMMARY,
  COUNCIL_PERSONAS,
} from '../data/councilPersonas';
import { MUSCLE_GROUPS, MUSCLE_GROUP_MAP } from '../data/muscleGroups';
import {
  calculateStreakDays,
  computeNeglectedMuscleGroups,
  getAthleteRank,
  getMuscleGroupHitCounts,
} from '../data/progressionEngine';

interface ProgressionAndCouncilModalProps {
  open: boolean;
  embedded?: boolean;
  initialSubTab?: 'progress' | 'council';
  progression: ProgressionState;
  onClose?: () => void;
  onTrainNeglectedGroup: (groupId: MuscleGroupId) => void;
  onResetProgression?: () => void;
}

export const ProgressionAndCouncilModal: React.FC<
  ProgressionAndCouncilModalProps
> = ({
  open,
  embedded = false,
  initialSubTab = 'progress',
  progression,
  onClose,
  onTrainNeglectedGroup,
  onResetProgression,
}) => {
  const [subTab, setSubTab] = useState<'progress' | 'council'>(initialSubTab);

  if (!open && !embedded) return null;

  const rank = getAthleteRank(progression.xp);
  const streak = calculateStreakDays(progression.completedLogs);
  const totalTonnage = progression.completedLogs.reduce(
    (sum, l) => sum + l.totalVolumeKg,
    0
  );
  const neglected = computeNeglectedMuscleGroups(progression.completedLogs);
  const hitCounts = getMuscleGroupHitCounts(progression.completedLogs);

  const content = (
    <div className="flex flex-col h-full overflow-hidden bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500/30 to-rose-500/20 border border-orange-500/40 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              Gelişim Radarı &amp; Uzmanlar Heyeti
            </h2>
            <p className="text-[11px] text-slate-400">
              {rank.titleTr} (Seviye {rank.level}) · 🔥 {streak} Günlük Seri
            </p>
          </div>
        </div>

        {!embedded && onClose && (
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950 text-xs font-bold shrink-0">
        <button
          onClick={() => setSubTab('progress')}
          className={`py-2.5 px-3 border-b-2 flex items-center justify-center gap-1.5 transition ${
            subTab === 'progress'
              ? 'border-orange-500 text-orange-400 bg-orange-500/5'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Gelişimim &amp; Kas Dengesi
        </button>
        <button
          onClick={() => setSubTab('council')}
          className={`py-2.5 px-3 border-b-2 flex items-center justify-center gap-1.5 transition ${
            subTab === 'council'
              ? 'border-cyan-400 text-cyan-300 bg-cyan-500/5'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          Uzmanlar Heyeti (6 Persona)
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {subTab === 'progress' ? (
          <>
            {/* Rank & Key Metrics */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Atlet Rütben
                  </div>
                  <div className="text-lg font-black text-white flex items-center gap-2">
                    <span style={{ color: rank.badgeColor }}>{rank.titleTr}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">
                      Lv.{rank.level}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-orange-400">
                    {rank.currentXp} XP
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Sonraki: {rank.nextLevelXp} XP
                  </div>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all"
                  style={{ width: `${rank.progressPercent}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Günlük Seri</div>
                  <div className="text-base font-black text-orange-400">
                    🔥 {streak} Gün
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Tamamlanan</div>
                  <div className="text-base font-black text-white">
                    {progression.completedLogs.length} Seans
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Toplam Tonaj</div>
                  <div className="text-base font-black text-emerald-400">
                    {totalTonnage.toLocaleString('tr-TR')} kg
                  </div>
                </div>
              </div>
            </div>

            {/* Neglected Muscle Radar */}
            <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/30 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-orange-300">
                <Flame className="w-4 h-4 text-orange-400" />
                Son 7 Günde En Az Çalışılan Kaslar (Öncelik Radarı)
              </div>
              <p className="text-[11px] text-slate-300">
                Dengeli bir atletik gelişim için aşağıdaki dinlenmiş bölgelerden birini seçip hemen 15–25 dakikalık oda programı kurabilirsin:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {neglected.map((gid) => {
                  const g = MUSCLE_GROUP_MAP.get(gid);
                  if (!g) return null;
                  return (
                    <button
                      key={gid}
                      onClick={() => {
                        onTrainNeglectedGroup(gid);
                        if (!embedded && onClose) onClose();
                      }}
                      className="p-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-orange-500/35 text-left transition space-y-1"
                    >
                      <div className="text-xs font-bold text-white truncate">
                        {g.nameTr.split(' (')[0]}
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">{hitCounts[gid]} seans</span>
                        <span className="text-orange-400 font-bold flex items-center gap-0.5">
                          <Zap className="w-3 h-3" /> Çalıştır
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 16 Muscle Group Activation Matrix */}
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-white">
                16 Fonksiyonel Kas Grubu Toplam Seans Dağılımı
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {MUSCLE_GROUPS.map((g) => (
                  <div
                    key={g.id}
                    className="p-2 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-1.5"
                  >
                    <span className="text-[11px] text-slate-300 truncate">
                      {g.nameTr.split(' (')[0]}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-cyan-300 shrink-0">
                      {hitCounts[g.id]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Workout History */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Son Tamamlanan Oda Antrenmanları
                </span>
                {onResetProgression && progression.completedLogs.length > 0 && (
                  <button
                    onClick={onResetProgression}
                    className="text-[10px] text-slate-500 hover:text-rose-400"
                  >
                    Geçmişi Sıfırla
                  </button>
                )}
              </div>

              {progression.completedLogs.length === 0 ? (
                <div className="p-5 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-400">
                  Henüz tamamlanmış bir oda seansın yok. İlk Kettlebell seansını bitirdiğinde tonaj, XP ve koç progresyon notları burada birikecek!
                </div>
              ) : (
                <div className="space-y-2">
                  {progression.completedLogs.slice(0, 10).map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-slate-900/75 border border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-white">
                          {log.titleTr}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {log.dateKey}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-[10px]">
                        <span className="px-2 py-0.5 rounded bg-orange-500/15 text-orange-300 font-bold">
                          {log.totalVolumeKg.toLocaleString('tr-TR')} kg Tonaj
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                          {log.totalSets} Set · {log.durationMin} Dk
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                          RPE:{' '}
                          {log.rpe === 'easy'
                            ? 'Kolay (+2 Tekrar)'
                            : log.rpe === 'ideal'
                              ? 'İdeal'
                              : 'Zorlayıcı'}
                        </span>
                      </div>
                      <div className="text-[11px] text-cyan-200">
                        {log.progressionNoteTr}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* EXPERT COUNCIL TAB (6 PERSONAS) */
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-500/35 text-xs text-cyan-100 leading-relaxed">
              <strong className="text-cyan-300 block mb-1">
                6 Kişilik Uzman Heyeti Ortak Tasarım Kararı:
              </strong>
              {COUNCIL_CONSENSUS_SUMMARY}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {COUNCIL_PERSONAS.map((persona) => (
                <div
                  key={persona.id}
                  className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl font-black text-xs flex items-center justify-center text-slate-950 shrink-0"
                        style={{ backgroundColor: persona.accentColor }}
                      >
                        {persona.avatarCode}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-white truncate">
                          {persona.name}
                        </h3>
                        <p className="text-[11px] font-semibold text-orange-300 truncate">
                          {persona.title}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {persona.specialty}
                        </p>
                      </div>
                    </div>

                    <ul className="space-y-1.5">
                      {persona.keyDecisions.map((dec, idx) => (
                        <li
                          key={idx}
                          className="text-[11px] text-slate-300 leading-relaxed flex items-start gap-2"
                        >
                          <CheckCircle2
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            style={{ color: persona.accentColor }}
                          />
                          <span>{dec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] text-amber-200 flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-amber-300">Oda Altın Kuralı:</strong>{' '}
                        {persona.roomTipTr}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Dumbbell className="w-3 h-3 text-slate-500 shrink-0" />
                      <span>{persona.architecturalImpact}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        {content}
      </div>
    </div>
  );
};
