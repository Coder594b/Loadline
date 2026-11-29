// A static picture of the product: a workday before and after Loadline.
type Item = { start: number; end: number; label: string; kind: "meeting" | "focus" | "break" };

const day: Item[] = [
  { start: 9, end: 9.5, label: "Standup", kind: "meeting" },
  { start: 9.5, end: 11, label: "Focus time", kind: "focus" },
  { start: 11, end: 12, label: "Roadmap review", kind: "meeting" },
  { start: 12, end: 13, label: "Client call", kind: "meeting" },
  { start: 13, end: 13.5, label: "Break", kind: "break" },
  { start: 14, end: 15.5, label: "Focus time", kind: "focus" },
  { start: 16, end: 16.5, label: "1:1", kind: "meeting" },
];

const START = 9;
const HOURS = 8;
const style = {
  meeting: "bg-slate-100 text-slate-600 border-slate-200",
  focus: "bg-[#eaf1fd] text-brand-dark border-brand/30",
  break: "bg-[#e6f4ee] text-ok border-ok/30",
};

const label = (h: number) => `${((Math.floor(h) + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`;

export function CalendarPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="card p-4">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="font-semibold">Tuesday</span>
          <span className="text-muted">Google Calendar</span>
        </div>
        <div className="relative h-[352px]">
          {Array.from({ length: HOURS + 1 }, (_, i) => (
            <div key={i} className="absolute inset-x-0 flex items-start gap-2" style={{ top: `${(i / HOURS) * 100}%` }}>
              <span className="-mt-2 w-8 text-right text-[10px] text-muted">{label(START + i)}</span>
              <span className="mt-0 h-px flex-1 bg-line" />
            </div>
          ))}
          {day.map((e) => (
            <div
              key={e.label + e.start}
              className={`absolute right-0 left-10 overflow-hidden rounded-md border px-2 py-0.5 text-xs leading-tight font-medium ${style[e.kind]}`}
              style={{ top: `${((e.start - START) / HOURS) * 100}%`, height: `calc(${((e.end - e.start) / HOURS) * 100}% - 2px)` }}
            >
              {e.label}
            </div>
          ))}
        </div>
      </div>
      <div className="card absolute -right-2 -bottom-8 w-48 p-3 shadow-lg sm:-right-8">
        <div className="text-[11px] font-medium text-muted">Your load</div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-semibold text-watch">58</span>
          <span className="text-xs font-medium text-watch">Getting heavy</span>
        </div>
        <div className="mt-1 text-[11px] text-muted">Added a focus block and a break</div>
      </div>
    </div>
  );
}
