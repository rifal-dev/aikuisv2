'use client';

import { useState } from 'react';
import { Hash, Gauge, Timer } from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────────

interface QuizSettingsProps {
  questionCount: number;
  setQuestionCount: (v: number) => void;
  difficulty: string;
  setDifficulty: (v: string) => void;
  timeLimit: number; // in minutes, 0 = no limit
  setTimeLimit: (v: number) => void;
  disabled?: boolean;
}

// ─── Option Card ────────────────────────────────────────────────────────────────

function OptionCard({
  label,
  value,
  selected,
  onClick,
  disabled,
  color = 'bg-white',
  activeColor = 'bg-neo-yellow',
}: {
  label: string;
  value: string | number;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
  color?: string;
  activeColor?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        'relative px-4 py-3 rounded-xl border-3 font-black text-sm transition-all',
        'hover:-translate-y-0.5 active:translate-y-0 select-none',
        selected
          ? `${activeColor} border-black shadow-[3px_3px_0px_#000] scale-[1.02]`
          : `${color} border-black/30 hover:border-black shadow-[2px_2px_0px_rgba(0,0,0,0.1)] hover:shadow-[3px_3px_0px_rgba(0,0,0,0.15)]`,
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
      ].join(' ')}
    >
      <span className="block text-base leading-tight">{value}</span>
      <span className={`block text-[10px] uppercase tracking-wider mt-0.5 ${selected ? 'text-black/70' : 'text-gray-400'}`}>
        {label}
      </span>
    </button>
  );
}

// ─── Custom Number Input ────────────────────────────────────────────────────────

function CustomInput({
  isActive,
  value,
  onActivate,
  onChange,
  disabled,
  placeholder,
  min,
  max,
  suffix,
}: {
  isActive: boolean;
  value: number;
  onActivate: () => void;
  onChange: (v: number) => void;
  disabled?: boolean;
  placeholder: string;
  min: number;
  max: number;
  suffix?: string;
}) {
  return (
    <div
      onClick={!isActive && !disabled ? onActivate : undefined}
      className={[
        'flex items-center gap-2 rounded-xl border-3 px-4 py-2.5 transition-all',
        isActive
          ? 'border-black bg-neo-blue/10 shadow-[3px_3px_0px_#000]'
          : 'border-dashed border-black/30 hover:border-black/50 cursor-pointer',
        disabled ? 'opacity-50 cursor-not-allowed' : '',
      ].join(' ')}
    >
      <span className="text-xs font-bold text-gray-500 whitespace-nowrap">✏️ Custom:</span>
      <input
        type="number"
        value={isActive ? value : ''}
        onChange={(e) => {
          const v = Math.max(min, Math.min(max, Number(e.target.value)));
          onChange(v);
        }}
        onFocus={onActivate}
        placeholder={placeholder}
        min={min}
        max={max}
        disabled={disabled}
        className="w-full bg-transparent font-black text-sm outline-none placeholder:text-gray-300 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      {suffix && <span className="text-xs font-bold text-gray-400 whitespace-nowrap">{suffix}</span>}
    </div>
  );
}

// ─── Section Wrapper ────────────────────────────────────────────────────────────

function SettingSection({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 ml-1">
        {icon}
        <label className="font-extrabold text-lg">{title}</label>
      </div>
      {children}
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────────

const QUESTION_PRESETS = [
  { value: 5, label: 'Singkat' },
  { value: 10, label: 'Ideal' },
  { value: 15, label: 'Tantangan' },
];

const DIFFICULTY_PRESETS = [
  { value: 'mudah', label: 'Dasar', color: 'bg-white', activeColor: 'bg-neo-green' },
  { value: 'sedang', label: 'Menengah', color: 'bg-white', activeColor: 'bg-neo-yellow' },
  { value: 'sulit', label: 'Expert', color: 'bg-white', activeColor: 'bg-neo-pink' },
];

const TIME_PRESETS = [
  { value: 0, label: 'Bebas' },
  { value: 10, label: '10 Menit' },
  { value: 20, label: '20 Menit' },
  { value: 30, label: '30 Menit' },
];

export default function QuizSettings({
  questionCount,
  setQuestionCount,
  difficulty,
  setDifficulty,
  timeLimit,
  setTimeLimit,
  disabled,
}: QuizSettingsProps) {
  const [isCustomQuestion, setIsCustomQuestion] = useState(
    !QUESTION_PRESETS.some((p) => p.value === questionCount)
  );
  const [isCustomTime, setIsCustomTime] = useState(
    !TIME_PRESETS.some((p) => p.value === timeLimit)
  );

  return (
    <div className="space-y-6">
      {/* ── Jumlah Soal ─────────────────────────────────────── */}
      <SettingSection
        icon={<Hash size={20} className="text-neo-blue" strokeWidth={3} />}
        title="Jumlah Soal"
      >
        <div className="grid grid-cols-3 gap-2">
          {QUESTION_PRESETS.map((p) => (
            <OptionCard
              key={p.value}
              value={p.value}
              label={p.label}
              selected={!isCustomQuestion && questionCount === p.value}
              onClick={() => {
                setIsCustomQuestion(false);
                setQuestionCount(p.value);
              }}
              disabled={disabled}
            />
          ))}
        </div>
        <CustomInput
          isActive={isCustomQuestion}
          value={questionCount}
          onActivate={() => setIsCustomQuestion(true)}
          onChange={(v) => {
            setIsCustomQuestion(true);
            setQuestionCount(v);
          }}
          disabled={disabled}
          placeholder="Masukkan jumlah soal..."
          min={1}
          max={50}
          suffix="soal"
        />
      </SettingSection>

      {/* ── Tingkat Kesulitan ────────────────────────────────── */}
      <SettingSection
        icon={<Gauge size={20} className="text-neo-orange" strokeWidth={3} />}
        title="Tingkat Kesulitan"
      >
        <div className="grid grid-cols-3 gap-2">
          {DIFFICULTY_PRESETS.map((p) => (
            <OptionCard
              key={p.value}
              value={p.value.charAt(0).toUpperCase() + p.value.slice(1)}
              label={p.label}
              selected={difficulty === p.value}
              onClick={() => setDifficulty(p.value)}
              disabled={disabled}
              color={p.color}
              activeColor={p.activeColor}
            />
          ))}
        </div>
      </SettingSection>

      {/* ── Waktu Pengerjaan ─────────────────────────────────── */}
      <SettingSection
        icon={<Timer size={20} className="text-neo-purple" strokeWidth={3} />}
        title="Waktu Pengerjaan"
      >
        <div className="grid grid-cols-4 gap-2">
          {TIME_PRESETS.map((p) => (
            <OptionCard
              key={p.value}
              value={p.value === 0 ? '∞' : `${p.value}`}
              label={p.label}
              selected={!isCustomTime && timeLimit === p.value}
              onClick={() => {
                setIsCustomTime(false);
                setTimeLimit(p.value);
              }}
              disabled={disabled}
              activeColor={p.value === 0 ? 'bg-gray-200' : 'bg-neo-purple/20'}
            />
          ))}
        </div>
        <CustomInput
          isActive={isCustomTime}
          value={timeLimit}
          onActivate={() => {
            setIsCustomTime(true);
            if (timeLimit === 0) setTimeLimit(15);
          }}
          onChange={(v) => {
            setIsCustomTime(true);
            setTimeLimit(v);
          }}
          disabled={disabled}
          placeholder="Masukkan waktu..."
          min={1}
          max={180}
          suffix="menit"
        />
      </SettingSection>
    </div>
  );
}
