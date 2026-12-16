import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, CircleHelp, LifeBuoy, Eye, Inbox, ListTodo, MoreHorizontal, Plus, Settings, Star, WifiOff } from 'lucide-react';
import { User } from '../../../types/crm';
import { addDays, formatDayLong, parseISODate, startOfWeek, toISODate, weekDates } from '../engine/time';
import { isScheduled } from '../engine/schedule';
import { useMyPlanState } from '../data/store';
import { Button, Card, WORK_STYLE } from './primitives';
import { Hint, useFollowHint } from './HelpUI';
import { useMyPlan } from './context';
import { WorkType } from '../types';

/** "⋯" menu beside To do and Basket: the less-used things (help, settings). */
const MoreMenu: React.FC<{ items: { label: string; icon: React.ReactNode; onSelect: () => void }[] }> = ({ items }) => {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key, true);
    wrap.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key, true);
    };
  }, [open]);
  const move = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const list = [...(wrap.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
  };
  return (
    <div ref={wrap} className="relative">
      <Button ref={trigger} variant="secondary" aria-label="More My Plan options" title="More" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)} icon={<MoreHorizontal className="h-5 w-5" />} />
      {open && (
        <div role="menu" aria-label="More My Plan options" onKeyDown={move} className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {items.map(it => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                it.onSelect();
              }}
              className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-[16px] font-medium text-slate-800 hover:bg-slate-100 focus:bg-slate-100"
            >
              <span className="text-slate-500">{it.icon}</span>
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const Header: React.FC<{ viewers: User[]; onViewUser: (id: string) => void }> = ({ viewers, onViewUser }) => {
  const { view, setView, date, setDate, today, openSheet, basket, viewUser, user, readOnly, banner } = useMyPlan();
  const state = useMyPlanState();
  const offline = state.simulateOffline || !state.online;
  const todo = state.actionPoints.filter(a => a.userId === viewUser.id && !a.done && a.dueDate && a.dueDate <= today).length;
  const followHint = useFollowHint();
  // The basket as it was when this person's plan opened: a new item is what the H7 hint is about.
  const basketAtStart = useRef(basket.length);
  const basketOwner = useRef(viewUser.id);
  if (basketOwner.current !== viewUser.id) {
    basketOwner.current = viewUser.id;
    basketAtStart.current = basket.length;
  }

  const shift = (dir: 1 | -1) => {
    if (view === 'day') setDate(addDays(date, dir));
    else if (view === 'week') setDate(addDays(startOfWeek(date), 7 * dir));
    else {
      const d = parseISODate(date);
      setDate(toISODate(new Date(d.getFullYear(), d.getMonth() + dir, 1)));
    }
  };

  const title =
    view === 'day'
      ? formatDayLong(date)
      : view === 'week'
        ? `Week of ${parseISODate(weekDates(date)[0]).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`
        : parseISODate(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const shortTitle =
    view === 'day'
      ? parseISODate(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      : view === 'week'
        ? (() => {
            const w = weekDates(date);
            const a = parseISODate(w[0]);
            const z = parseISODate(w[w.length - 1]);
            return `${a.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}–${a.getMonth() === z.getMonth() ? z.getDate() : z.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
          })()
        : parseISODate(date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2.5 text-[26px] font-extrabold leading-tight tracking-tight text-slate-900">
            <CalendarDays className="h-6 w-6 text-blue-600" />
            {readOnly ? `${viewUser.firstName}’s plan` : 'My plan'}
          </h1>
          <p className={`mt-1 max-w-3xl text-[15px] text-slate-600 ${readOnly ? '' : 'hidden sm:block'}`}>
            {readOnly ? 'Read-only. You can suggest a priority for them.' : 'Plan your visits, calls and messages, then log how they went.'}
          </p>
          {offline && (
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-ink-2 px-3 py-1 text-[13px] font-semibold text-onaccent">
              <WifiOff className="h-4 w-4" /> Offline. Everything you log is saved on this device and syncs when you’re back online.
            </span>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:pt-1">
          {viewers.length > 0 && (
            <label className="flex items-center gap-2 text-[15px] font-medium text-slate-700">
              <Eye className="h-5 w-5 text-slate-500" />
              <select
                aria-label="Whose plan to view"
                className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-3 text-[16px]"
                value={viewUser.id}
                onChange={e => onViewUser(e.target.value)}
              >
                <option value={user.id}>My own plan</option>
                {viewers.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.firstName} {v.lastName} ({v.region})
                  </option>
                ))}
              </select>
            </label>
          )}
          <Button variant="secondary" aria-label={`To do, ${todo} due`} onClick={() => openSheet({ kind: 'todo' })} icon={<ListTodo className="h-5 w-5" />}>
            To do{todo ? <span className="ml-1 rounded-full bg-danger px-2 text-[13px] text-onaccent">{todo}</span> : null}
          </Button>
          <Button
            variant="secondary"
            aria-label={`Basket, ${basket.length} waiting to plan`}
            onClick={() => {
              followHint('H7');
              openSheet({ kind: 'basket' });
            }}
            icon={<Inbox className="h-5 w-5" />}
          >
            Basket <span className="ml-1 rounded-full bg-slate-100 px-2 text-[13px]">{basket.length}</span>
          </Button>
          <MoreMenu
            items={[
              { label: 'Help', icon: <LifeBuoy className="h-5 w-5" />, onSelect: () => openSheet({ kind: 'help' }) },
              { label: 'How My Plan works', icon: <CircleHelp className="h-5 w-5" />, onSelect: () => openSheet({ kind: 'walkthrough', start: view === 'week' ? 3 : 0 }) },
              ...(!readOnly ? [{ label: 'My Plan settings', icon: <Settings className="h-5 w-5" />, onSelect: () => openSheet({ kind: 'settings' }) }] : [])
            ]}
          />
        </div>
      </div>

      {/* First time something goes in the basket: say where it went. */}
      <Hint id="H7" due={!readOnly && basket.length > basketAtStart.current} className="lg:ml-auto lg:max-w-md" />

      {readOnly && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-indigo-200 bg-indigo-50 p-3">
          <span className="text-[16px] font-semibold text-indigo-950">
            You’re viewing {viewUser.firstName}’s plan (read-only).
          </span>
          <Button
            variant="primary"
            icon={<Star className="h-5 w-5" />}
            onClick={() => openSheet({ kind: 'add', preset: { planLater: true, priorityFrom: `${user.firstName} ${user.lastName}`, nonce: Date.now() } })}
          >
            Suggest a priority for {viewUser.firstName}
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1 md:inline-grid md:w-auto" role="tablist" aria-label="Plan view">
        {(
          [
            ['day', 'Day'],
            ['week', 'Plan my week'],
            ['month', 'Month']
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => {
              // On Fri / Sat / Sun, "Plan my week" means next week.
              if (v === 'week' && date === today) {
                const dow = parseISODate(today).getDay();
                if (dow === 5 || dow === 6 || dow === 0) setDate(addDays(startOfWeek(today), 7));
              }
              setView(v);
            }}
            className={`min-h-[48px] cursor-pointer rounded-xl text-[16px] font-bold transition md:min-h-[44px] md:px-6 md:text-[15px] ${view === v ? 'bg-white text-slate-900 shadow' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {v === 'week' ? (
              <>
                <span className="sm:hidden">Week</span>
                <span className="hidden sm:inline">{label}</span>
              </>
            ) : (
              label
            )}
          </button>
        ))}
      </div>

      {view !== 'day' && !readOnly && banner?.('line')}

      {/* Date and arrows stay together on one line; the action buttons drop to the next line when there isn't room. */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:min-w-[28rem] sm:gap-2">
          <Button variant="secondary" aria-label={view === 'day' ? 'Previous day' : view === 'week' ? 'Previous week' : 'Previous month'} onClick={() => shift(-1)} icon={<ChevronLeft className="h-6 w-6" />} className="w-12 shrink-0 !px-0" />
          <h2 className="min-w-0 flex-1 truncate whitespace-nowrap text-center text-[17px] font-bold text-slate-900 sm:text-[19px]" aria-live="polite">
            <span className="hidden sm:inline">{title}</span>
            <span className="text-[15px] sm:hidden">{shortTitle}</span>
          </h2>
          <Button variant="secondary" aria-label={view === 'day' ? 'Next day' : view === 'week' ? 'Next week' : 'Next month'} onClick={() => shift(1)} icon={<ChevronRight className="h-6 w-6" />} className="w-12 shrink-0 !px-0" />
          {/* On phones, "Today" only shows once you've moved away from today. */}
          <Button variant={date === today ? 'ghost' : 'soft'} onClick={() => setDate(today)} className={`shrink-0 !px-3 ${date === today ? 'max-sm:!hidden' : ''}`}>
            Today
          </Button>
        </div>
        {view === 'day' && !readOnly && date >= today && (
          <div className="ml-auto hidden shrink-0 items-center gap-2 sm:flex">
            {date === today && viewUser.id === user.id && (
              <Button variant="secondary" onClick={() => openSheet({ kind: 'logpick' })} icon={<ClipboardCheck className="h-5 w-5" />}>
                Log a visit or call
              </Button>
            )}
            <Button variant="primary" onClick={() => openSheet({ kind: 'addchoose', date })} icon={<Plus className="h-5 w-5" />}>
              Add
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export const MonthView: React.FC = () => {
  const { date, today, daySlots, layout, setDate, setView, basket, slots, viewUser } = useMyPlan();
  const d = parseISODate(date);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const gridStart = startOfWeek(toISODate(first));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const monthKey = toISODate(first).slice(0, 7);
  const monthSlots = slots.filter(s => s.userId === viewUser.id && s.date?.startsWith(monthKey) && isScheduled(s));
  const visits = monthSlots.filter(s => s.how === 'in_person' && s.target.kind !== 'block');
  const doneCount = monthSlots.filter(s => s.status === 'done').length;
  const trips = cells.filter(c => c.startsWith(monthKey) && layout(c).warnings.some(w => w.code === 'out_of_town'));
  const order: WorkType[] = ['prospect', 'signup', 'client', 'group'];

  return (
    <div className="pb-16">
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['Visits planned', visits.length],
          ['Visits and calls done', doneCount],
          ['Trip days', trips.length],
          ['In your basket', basket.length]
        ].map(([l, v]) => (
          <Card key={l as string} className="p-3">
            <div className="text-[14px] font-medium text-slate-500">{l}</div>
            <div className="text-[24px] font-extrabold text-slate-900">{v}</div>
          </Card>
        ))}
      </div>
      {/* Key first, so the coloured numbers make sense before you reach them. */}
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-slate-600">
        {order.map(w => (
          <span key={w} className="inline-flex items-center gap-1.5">
            <span className={`h-3 w-3 rounded-full ${WORK_STYLE[w].dot}`} />
            {w === 'prospect' ? 'Prospect' : w === 'signup' ? 'Signing up' : w === 'client' ? 'Client' : 'Dealer group'}
          </span>
        ))}
        <span>· Tap a day to open it</span>
      </div>
      <Card className="p-0.5 sm:p-3">
        <div className="grid grid-cols-7 gap-px text-center sm:gap-1 text-[13px] font-semibold text-slate-500">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => (
            <div key={x} className="py-1">
              {x}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px sm:gap-1">
          {cells.map(c => {
            const inMonth = c.startsWith(monthKey);
            const items = daySlots(c).filter(isScheduled);
            const counts = order.map(w => items.filter(s => s.workType === w).length);
            const trip = layout(c).warnings.some(w => w.code === 'out_of_town');
            return (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setDate(c);
                  setView('day');
                }}
                className={`flex min-h-[76px] flex-col items-start rounded-xl border p-1.5 text-left transition hover:border-blue-400 sm:min-h-[92px] ${
                  c === today ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
                } ${inMonth ? 'bg-white' : 'bg-slate-50 text-slate-500'}`}
                aria-label={`${formatDayLong(c)}: ${items.length} items`}
              >
                <span className={`text-[15px] font-bold ${c < today && inMonth ? 'text-slate-500' : ''}`}>{parseISODate(c).getDate()}</span>
                <div className="mt-1 flex flex-wrap gap-0.5">
                  {order.map((w, i) =>
                    counts[i] ? (
                      <span key={w} className={`inline-flex items-center gap-0.5 rounded-full px-1 text-[12px] font-bold text-onaccent ${WORK_STYLE[w].dot}`}>
                        {counts[i]}
                      </span>
                    ) : null
                  )}
                </div>
                {trip && <span className="mt-auto rounded bg-rose-100 px-1 text-[12px] font-bold text-rose-800">Trip</span>}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
