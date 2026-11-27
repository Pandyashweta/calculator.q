import {
  ArrowLeftRight,
  Atom,
  BarChart3,
  Briefcase,
  Calculator,
  CalendarClock,
  Compass,
  Cpu,
  Film,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Hammer,
  HeartPulse,
  Landmark,
  Orbit,
  Sigma,
  Terminal,
  TestTubes,
  Triangle,
  type LucideProps,
} from 'lucide-react';

const ICON_MAP = {
  Calculator,
  FlaskConical,
  Sigma,
  Landmark,
  CalendarClock,
  ArrowLeftRight,
  Terminal,
  BarChart3,
  Triangle,
  HeartPulse,
  Hammer,
  Atom,
  TestTubes,
  Briefcase,
  GraduationCap,
  Orbit,
  Compass,
  Gamepad2,
  Film,
  Cpu,
};

export function CategoryIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] ?? Calculator;
  return <Icon {...props} />;
}
