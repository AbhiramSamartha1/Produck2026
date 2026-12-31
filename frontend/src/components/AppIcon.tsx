import { HugeiconsIcon } from "@hugeicons/react";
import {
  Home01Icon, Search01Icon, GlobeIcon, BookOpen01Icon, History, Mic01Icon, Cupcake01Icon,
  CheckmarkCircle01Icon, Alert01Icon, Cancel01Icon, SparklesIcon, CopyIcon,
  Delete01Icon, RefreshIcon, ArrowUpRight01Icon, ArrowRight01Icon, ArrowDown01Icon,
  ArrowUp01Icon, PlayIcon, PauseIcon, VolumeHighIcon, MuteIcon, Calendar01Icon,
  FilterIcon, DocumentValidationIcon, ShieldCheck, PrinterIcon, ChevronUp,
  Loading01Icon, DatabaseIcon, LinkIcon, Clock01Icon, ListViewIcon, InformationSquareIcon
} from "@hugeicons/core-free-icons";

// Single icon vocabulary for the whole app. All icons are free Stroke Rounded.
const icons = {
  home: Home01Icon, search: Search01Icon, globe: GlobeIcon, book: BookOpen01Icon,
  history: History, microphone: Mic01Icon, check: CheckmarkCircle01Icon,
  alert: Alert01Icon, close: Cancel01Icon, sparkle: SparklesIcon, copy: CopyIcon,
  trash: Delete01Icon, refresh: RefreshIcon, external: ArrowUpRight01Icon,
  next: ArrowRight01Icon, down: ArrowDown01Icon, up: ArrowUp01Icon, play: PlayIcon,
  pause: PauseIcon, volume: VolumeHighIcon, mute: MuteIcon, calendar: Calendar01Icon,
  filter: FilterIcon, document: DocumentValidationIcon, shield: ShieldCheck,
  print: PrinterIcon, chevronUp: ChevronUp, loading: Loading01Icon,
  database: DatabaseIcon, link: LinkIcon, clock: Clock01Icon, list: ListViewIcon,
  info: InformationSquareIcon, cupcake: Cupcake01Icon
} as const;

export type AppIconName = keyof typeof icons;

export default function AppIcon({ name, size = 18, className = "" }: {
  name: AppIconName; size?: number; className?: string;
}) {
  return <HugeiconsIcon icon={icons[name]} size={Math.round(size * 1.16)} strokeWidth={2} className={`pl-icon ${className}`.trim()} aria-hidden="true" />;
}
