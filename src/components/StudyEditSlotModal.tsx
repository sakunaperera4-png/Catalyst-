import React, { useState } from 'react';
import {
  AlarmClock,
  CheckCircle2,
  ListChecks,
  Plus,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  formatTime12h,
  getDayOfWeekFromDateStr,
  getWeekDatesForRef,
  getWeekKey,
  SLOT_OVERRIDE_COLORS,
  STUDY_CATEGORIES,
  type DayOfWeekName,
  type StudyCategoryId,
  type StudySubject,
  type StudySubtask,
  type StudyTask,
} from '../data/studyTypes';

interface StudyEditSlotModalProps {
  task: StudyTask | null;
  subjects: StudySubject[];
  referenceDateStr: string;
  onClose: () => void;
  onSave: (task: StudyTask) => void;
  onSaveMany?: (tasks: StudyTask[]) => void;
  onDelete?: (taskId: string) => void;
}

export const StudyEditSlotModal: React.FC<StudyEditSlotModalProps> = ({
  task,
  subjects,
  referenceDateStr,
  onClose,
  onSave,
  onSaveMany,
  onDelete,
}) => {
  const isNew = !task;
  const initialDay: DayOfWeekName =
    task?.dayOfWeek || getDayOfWeekFromDateStr(task?.dateStr || referenceDateStr);

  const [title, setTitle] = useState(task?.title || '');
  const [daySelection, setDaySelection] = useState<DayOfWeekName | 'EVERYDAY' | 'WEEKDAYS'>(initialDay);
  const [startTime, setStartTime] = useState(task?.startTime || '09:00');
  const [endTime, setEndTime] = useState(task?.endTime || '11:00');
  const [completed, setCompleted] = useState(Boolean(task?.completed));
  const [starred, setStarred] = useState(Boolean(task?.starred));
  const [customAlarmEnabled, setCustomAlarmEnabled] = useState(Boolean(task?.customAlarmEnabled));
  const [customAlarmTime, setCustomAlarmTime] = useState(task?.customAlarmTime || task?.startTime || '09:00');
  const [isFreeTime, setIsFreeTime] = useState(Boolean(task?.isFreeTime));
  const [category, setCategory] = useState<StudyCategoryId>(task?.category || 'biology');
  const [subjectId, setSubjectId] = useState(task?.subjectId || subjects[0]?.id || '');
  const [customColor, setCustomColor] = useState<string>(task?.customColor || '');
  const [teacher, setTeacher] = useState(task?.teacher || '');
  const [notes, setNotes] = useState(task?.notes || '');
  const [subtasks, setSubtasks] = useState<StudySubtask[]>(task?.subtasks || []);
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [inboxUnscheduled, setInboxUnscheduled] = useState(Boolean(task?.inboxUnscheduled));
  const [oneWeekOnly, setOneWeekOnly] = useState(Boolean(task?.oneWeekOnly));

  const handleAddSubtask = () => {
    const trimmed = newSubtaskText.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, { id: `st-${Date.now()}-${prev.length}`, text: trimmed, done: false }]);
    setNewSubtaskText('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weekDates = getWeekDatesForRef(referenceDateStr);
    const finalCategory: StudyCategoryId = isFreeTime ? 'free-time' : category;
    const baseKey = task?.weekKey || getWeekKey(referenceDateStr);

    const buildTaskForDay = (targetDay: DayOfWeekName, idxSuffix = ''): StudyTask => {
      const matchingDate =
        weekDates.find((w) => w.dayName === targetDay)?.dateStr || task?.dateStr || referenceDateStr;
      return {
        id: task?.id || `slot-${Date.now()}${idxSuffix ? `-${idxSuffix}` : ''}`,
        dateStr: matchingDate,
        dayOfWeek: targetDay,
        startTime,
        endTime,
        title: title.trim() || (isFreeTime ? 'Free Time & Break' : 'New Study Slot'),
        subjectId,
        category: finalCategory,
        priority: finalCategory === 'sleep' || isFreeTime ? 'low' : 'high',
        completed,
        notifyEnabled: starred || customAlarmEnabled || finalCategory !== 'sleep',
        starred,
        customAlarmEnabled,
        customAlarmTime: customAlarmEnabled ? customAlarmTime : undefined,
        isFreeTime,
        customColor: customColor || undefined,
        teacher: teacher.trim() || undefined,
        notes: notes.trim() || undefined,
        subtasks: subtasks.length > 0 ? subtasks : undefined,
        inboxUnscheduled,
        oneWeekOnly,
        weekKey: baseKey,
      };
    };

    if (isNew && (daySelection === 'EVERYDAY' || daySelection === 'WEEKDAYS') && onSaveMany) {
      const daysToCreate: DayOfWeekName[] =
        daySelection === 'EVERYDAY'
          ? [...DAYS_OF_WEEK]
          : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
      onSaveMany(daysToCreate.map((d, i) => buildTaskForDay(d, `${d.slice(0, 3)}-${i}`)));
      return;
    }

    const singleDay: DayOfWeekName =
      daySelection === 'EVERYDAY' || daySelection === 'WEEKDAYS' ? initialDay : daySelection;
    onSave(buildTaskForDay(singleDay));
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] max-h-[90vh] rounded-3xl bg-slate-950/92 backdrop-blur-2xl border border-white/20 shadow-[0_32px_90px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden text-white"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/12 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/35 flex items-center justify-center text-indigo-300">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-display text-[15px] font-bold text-white">
                {isNew ? 'Create 24×7 Schedule Slot' : 'Edit 24×7 Schedule Slot'}
              </h3>
              <p className="text-[11px] text-white/55">
                Update timings, change day slot, custom colors, alarms, or set Free Time
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close slot editor"
            className="w-8 h-8 rounded-xl bg-white/8 hover:bg-white/16 flex items-center justify-center text-white/75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll p-5 space-y-4">
          {/* Slot Title */}
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-semibold text-white/60 mb-1.5">
              Slot Title / Subject Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., SCHOOL, Bio pre lessons, CHEM PAST PAPER MCQ..."
              className="w-full h-10 px-3.5 rounded-xl bg-white/[0.06] border border-white/15 text-[13px] font-semibold text-white outline-none focus:border-indigo-400"
              autoFocus
            />
          </div>

          {/* Day & Time Window */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-white/60 mb-1">
                Day of Week
              </label>
              <select
                value={daySelection}
                onChange={(e) =>
                  setDaySelection(e.target.value as DayOfWeekName | 'EVERYDAY' | 'WEEKDAYS')
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-900 border border-white/15 text-[12.5px] font-medium text-white outline-none focus:border-indigo-400"
              >
                {isNew && onSaveMany && (
                  <>
                    <option value="EVERYDAY" className="bg-slate-900">
                      Everyday (All 7 Days)
                    </option>
                    <option value="WEEKDAYS" className="bg-slate-900">
                      Weekdays (Mon–Fri)
                    </option>
                  </>
                )}
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d} className="bg-slate-900">
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-white/60 mb-1">
                Start ({formatTime12h(startTime)})
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-[12.5px] font-mono text-white outline-none focus:border-indigo-400"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-white/60 mb-1">
                End ({formatTime12h(endTime)})
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-[12.5px] font-mono text-white outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          {/* Status & Alarm Interactive Toggles */}
          <div className="space-y-2">
            {/* Mark Slot Completed */}
            <button
              type="button"
              onClick={() => setCompleted((v) => !v)}
              className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                completed
                  ? 'bg-emerald-500/15 border-emerald-400/45'
                  : 'bg-white/[0.04] border-white/12 hover:bg-white/[0.07]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${completed ? 'text-emerald-300' : 'text-white/45'}`}
                />
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-white">Mark Slot as Completed</div>
                  <div className="text-[10.5px] text-white/55 truncate">
                    Tracks daily completion rate & advances your weekly study progress indicator
                  </div>
                </div>
              </div>
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  completed ? 'border-emerald-300 bg-emerald-400 text-slate-950' : 'border-white/30'
                }`}
              >
                {completed && '✓'}
              </span>
            </button>

            {/* Arm Starred Slot Desktop Alarm */}
            <button
              type="button"
              onClick={() => setStarred((v) => !v)}
              className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                starred
                  ? 'bg-amber-500/15 border-amber-400/50'
                  : 'bg-amber-500/[0.05] border-amber-400/20 hover:bg-amber-500/10'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Star
                  className={`w-4 h-4 shrink-0 ${
                    starred ? 'text-amber-300 fill-amber-300' : 'text-amber-300/70'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-amber-200">
                    Arm Starred Slot Desktop Alarm
                  </div>
                  <div className="text-[10.5px] text-amber-100/55 truncate">
                    Triggers desktop popup notification & 3-chime alarm before/at slot start & expiry
                  </div>
                </div>
              </div>
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  starred ? 'border-amber-300 bg-amber-300 text-slate-950' : 'border-white/30'
                }`}
              >
                {starred && '★'}
              </span>
            </button>

            {/* Set Custom Task Alarm (Exact Time & Ringtone) */}
            <div className="rounded-2xl border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <AlarmClock className="w-4 h-4 text-rose-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-rose-200">
                    Set Custom Task Alarm (Exact Time &amp; Ringtone)
                  </div>
                  <div className="text-[10.5px] text-rose-100/60">
                    Schedule a specific study alarm for &ldquo;{title || 'this slot'}&rdquo;
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {customAlarmEnabled && (
                  <input
                    type="time"
                    value={customAlarmTime}
                    onChange={(e) => setCustomAlarmTime(e.target.value)}
                    className="h-7 px-2 rounded-lg bg-slate-900 border border-rose-300/40 text-[11px] font-mono text-white"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setCustomAlarmEnabled((v) => !v)}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                    customAlarmEnabled
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-rose-500 hover:bg-rose-400 text-white'
                  }`}
                >
                  {customAlarmEnabled ? 'Alarm Armed' : '+ Alarm'}
                </button>
              </div>
            </div>

            {/* Mark as Free Time / Break (#FFFFFF) */}
            <button
              type="button"
              onClick={() => setIsFreeTime((v) => !v)}
              className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                isFreeTime
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-white/[0.04] border-white/15 hover:bg-white/[0.08]'
              }`}
            >
              <div className="min-w-0">
                <div className={`text-[12.5px] font-bold ${isFreeTime ? 'text-slate-950' : 'text-white'}`}>
                  Mark as Free Time / Break
                </div>
                <div className={`text-[10.5px] ${isFreeTime ? 'text-slate-600' : 'text-white/55'}`}>
                  Auto-highlights this slot in crisp white (#FFFFFF) across Grid, Table, &amp; Poster views
                </div>
              </div>
              <span
                className={`w-5 h-5 rounded-full border-2 shrink-0 ${
                  isFreeTime ? 'bg-slate-950 border-slate-950' : 'bg-white border-white/40'
                }`}
              />
            </button>

            {/* One Week Only (Auto-Refresh Weekly Cycle) */}
            <button
              type="button"
              onClick={() => setOneWeekOnly((v) => !v)}
              className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                oneWeekOnly
                  ? 'bg-sky-400/20 border-sky-300/60'
                  : 'bg-white/[0.04] border-white/12 hover:bg-white/[0.08]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-sky-200">
                  For This Week Only (Clears on Week Refresh)
                </div>
                <div className="text-[10.5px] text-white/55">
                  Automatically clears when the weekly planner refreshes at the start of a new week
                </div>
              </div>
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  oneWeekOnly ? 'border-sky-300 bg-sky-400 text-slate-950 font-bold' : 'border-white/30'
                }`}
              >
                {oneWeekOnly && '✓'}
              </span>
            </button>
          </div>

          {/* Subject & Card Color Theme Chips */}
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-semibold text-white/60 mb-1.5">
              Subject &amp; Card Color Theme
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {STUDY_CATEGORIES.map((cat) => {
                const selected = !isFreeTime && category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setIsFreeTime(cat.id === 'free-time');
                      setCategory(cat.id);
                    }}
                    className={`h-8 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-2 truncate transition-all ${
                      selected
                        ? 'bg-indigo-500/25 border-indigo-400 text-white shadow'
                        : 'bg-white/[0.04] border-white/12 text-white/75 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Slot Color Override (16 Swatches) */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/12 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-white/65">
                Slot Color Override (Optional)
              </span>
              {customColor && (
                <button
                  type="button"
                  onClick={() => setCustomColor('')}
                  className="text-[10.5px] text-indigo-300 hover:underline"
                >
                  Reset Default
                </button>
              )}
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {SLOT_OVERRIDE_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setCustomColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`h-6 rounded-md transition-transform ${
                    customColor === hex ? 'ring-2 ring-white scale-105' : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Linked Subject + Teacher / Mentor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {subjects.length > 0 && (
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-white/60 mb-1">
                  Linked Study Subject
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-slate-900 border border-white/15 text-[12px] text-white outline-none focus:border-indigo-400"
                >
                  <option value="">General / Unlinked</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={subjects.length === 0 ? 'sm:col-span-2' : ''}>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-white/60 mb-1">
                <UserCheck className="w-3 h-3 inline mr-1" />
                Teacher / Mentor (Optional)
              </label>
              <input
                type="text"
                value={teacher}
                onChange={(e) => setTeacher(e.target.value)}
                placeholder="e.g., Anuradha Sir, Chamara Sir, Muthugala Sir"
                className="w-full h-9 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-[12px] text-white outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          {/* Notes + Structured Subtasks Checklist (0/3) */}
          <div className="space-y-2.5">
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-white/60 mb-1">
                Notes / Summary
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Topics to cover, pages, or paper details..."
                className="w-full px-3 py-2 rounded-xl bg-white/[0.06] border border-white/15 text-[12px] text-white outline-none focus:border-indigo-400 resize-none"
              />
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/12 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] uppercase tracking-wider font-semibold text-white/70 flex items-center gap-1.5">
                  <ListChecks className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Structured Subtasks ({subtasks.filter((s) => s.done).length}/{subtasks.length})</span>
                </span>
                <label className="flex items-center gap-1.5 text-[11px] text-white/65 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inboxUnscheduled}
                    onChange={(e) => setInboxUnscheduled(e.target.checked)}
                    className="rounded"
                  />
                  <span>Keep in Inbox tray</span>
                </label>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newSubtaskText}
                  onChange={(e) => setNewSubtaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSubtask();
                    }
                  }}
                  placeholder="Add checklist step..."
                  className="flex-1 h-8 px-2.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] text-white outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSubtask}
                  className="h-8 px-2.5 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/35 border border-emerald-300/35 text-emerald-200 text-[11px] font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {subtasks.length > 0 && (
                <div className="space-y-1 max-h-28 overflow-y-auto soundbeats-scroll">
                  {subtasks.map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-white/[0.04] text-[11.5px]"
                    >
                      <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.done}
                          onChange={() =>
                            setSubtasks((prev) =>
                              prev.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x))
                            )
                          }
                        />
                        <span className={st.done ? 'line-through text-white/45 truncate' : 'text-white/90 truncate'}>
                          {st.text}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== st.id))}
                        className="text-white/40 hover:text-rose-300"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-white/12 flex items-center justify-between gap-2 shrink-0 bg-slate-950/60">
          <div>
            {task && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                className="h-9 px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 text-[12px] font-semibold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Slot</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl bg-white/8 hover:bg-white/14 text-white/80 text-[12px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[12.5px] font-bold shadow-lg flex items-center gap-1.5"
            >
              <span>✓ Save Changes</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
