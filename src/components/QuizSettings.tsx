'use client';

import { useState, useEffect } from 'react';
import { Hash, Gauge, Timer, Gem } from 'lucide-react';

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

// ─── Coin Cost Calculator ───────────────────────────────────────────────────────

export function calculateCoinCost(questionCount: number, difficulty: string, fileSizeMB?: number): number {
  let cost = 0;
  if (questionCount > 40) cost += 10;
  else if (questionCount > 30) cost += 8;
  else if (questionCount > 20) cost += 5;
  else if (questionCount > 15) cost += 2;
  
  if (difficulty === 'sulit') cost += 2; // Surcharge tingkat sulit
  
  if (fileSizeMB !== undefined && fileSizeMB > 0) {
    if (fileSizeMB <= 5) cost += 1;
    else cost += 5;
  }
  
  return cost;
}

// ─── Option Card ────────────────────────────────────────────────────────────────

function OptionCard({
  label,
  value,
  onClick,
  disabled,
  color = 'bg-white',
}: {
  label: string;
  value: string | number;
  onClick: () => void;
  disabled?: boolean;
  color?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        'relative px-2 py-3 md:py-4 rounded-2xl border-4 transition-all',
        'hover:-translate-y-1 active:translate-y-0 select-none flex flex-col items-center justify-center text-center',
        `${color} border-black shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] hover:bg-gray-50`,
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
      ].join(' ')}
    >
      <span className="block text-xl font-black leading-none mb-1 text-black">{value}</span>
      <span className="block text-[10px] font-extrabold uppercase tracking-widest text-gray-500">
        {label}
      </span>
    </button>
  );
}

// ─── Option Card With Selected State ────────────────────────────────────────────

function OptionCardSelectable({
  label,
  value,
  selected,
  onClick,
  disabled,
  color = 'bg-white',
  activeColor = 'bg-neo-yellow',
  coinCost,
}: {
  label: string;
  value: string | number;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
  color?: string;
  activeColor?: string;
  coinCost?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        'relative px-2 py-3 md:py-4 rounded-2xl border-4 transition-all',
        'hover:-translate-y-1 active:translate-y-0 select-none flex flex-col items-center justify-center text-center',
        selected
          ? `${activeColor} border-black shadow-[6px_6px_0px_#000] -translate-y-1`
          : `${color} border-black shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] hover:bg-gray-50`,
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
      ].join(' ')}
    >
      {/* Coin Cost Badge (pojok kanan atas) */}
      {coinCost !== undefined && coinCost > 0 && (
        <span className="absolute -top-2 -right-2 flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 text-white text-[9px] font-black border-2 border-black shadow-[2px_2px_0px_#000] z-10">
          <Gem size={9} />
          {coinCost}
        </span>
      )}
      {coinCost !== undefined && coinCost === 0 && (
        <span className="absolute -top-2 -right-2 flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-neo-green text-black text-[9px] font-black border-2 border-black shadow-[2px_2px_0px_#000] z-10">
          Free
        </span>
      )}
      <span className="block text-xl font-black leading-none mb-1 text-black">{value}</span>
      <span className={`block text-[10px] font-extrabold uppercase tracking-widest ${selected ? 'text-black/80' : 'text-gray-500'}`}>
        {label}
      </span>
    </button>
  );
}

// ─── Custom Number Input ────────────────────────────────────────────────────────

function CustomInput({
  value,
  onChange,
  disabled,
  placeholder,
  min,
  max,
  suffix,
  labelPrefix = "✏️ Custom:",
  isPro,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  placeholder: string;
  min: number;
  max: number;
  suffix?: string;
  labelPrefix?: string;
  isPro?: boolean;
}) {
  const [localVal, setLocalVal] = useState(value.toString());

  useEffect(() => {
    setLocalVal(value.toString());
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalVal(e.target.value);
    const parsed = parseInt(e.target.value, 10);
    if (!isNaN(parsed)) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    let parsed = parseInt(localVal, 10);
    if (isNaN(parsed) || parsed < min) {
      parsed = min;
    } else if (parsed > max) {
      parsed = max;
    }
    setLocalVal(parsed.toString());
    onChange(parsed);
  };

  return (
    <div
      className={[
        'flex items-center gap-2 rounded-2xl border-4 px-4 py-3 md:py-4 transition-all mt-4',
        isPro
          ? 'border-amber-500 bg-amber-50/50 shadow-[4px_4px_0px_#B45309] focus-within:shadow-[6px_6px_0px_#B45309] focus-within:-translate-y-1'
          : 'border-black bg-white shadow-[4px_4px_0px_#000] focus-within:shadow-[6px_6px_0px_#000] focus-within:-translate-y-1',
        disabled ? 'opacity-50 cursor-not-allowed' : '',
      ].join(' ')}
    >
      <span className="text-sm font-extrabold text-gray-700 whitespace-nowrap">{labelPrefix}</span>
      <input
        type="number"
        value={localVal}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        min={min}
        max={max}
        disabled={disabled}
        className="w-full bg-transparent font-black text-base text-black outline-none placeholder:text-gray-400 placeholder:font-bold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      {isPro && (
        <span className="flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 text-white text-[10px] font-black border-2 border-black whitespace-nowrap">
          <Gem size={10} /> {parseInt(localVal) > 40 ? '10' : parseInt(localVal) > 30 ? '8' : parseInt(localVal) > 20 ? '5' : '2'}
        </span>
      )}
      {suffix && <span className="text-sm font-black text-gray-400 whitespace-nowrap uppercase tracking-widest">{suffix}</span>}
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
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4 border-b-4 border-black pb-3">
        {icon}
        <label className="font-black text-xl text-black uppercase tracking-tight">{title}</label>
      </div>
      {children}
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────────

const QUESTION_PRESETS = [
  { value: 10, label: 'Ideal', coinCost: 0 },
  { value: 15, label: 'Tantangan', coinCost: 0 },
  { value: 20, label: 'Extra', coinCost: 2 },
  { value: 30, label: 'Besar', coinCost: 5 },
  { value: 40, label: 'Jumbo', coinCost: 8 },
  { value: 50, label: 'Maksimal', coinCost: 10 },
];

const DIFFICULTY_PRESETS = [
  { value: 'mudah', label: 'Dasar', color: 'bg-white', activeColor: 'bg-neo-green', coinCost: 0 },
  { value: 'sedang', label: 'Menengah', color: 'bg-white', activeColor: 'bg-neo-yellow', coinCost: 0 },
  { value: 'sulit', label: 'Expert', color: 'bg-white', activeColor: 'bg-neo-pink', coinCost: 2 },
];

const TIME_PRESETS = [
  { value: 0, label: 'Bebas', coinCost: 0 },
  { value: 10, label: 'Menit', coinCost: 0 },
  { value: 20, label: 'Menit', coinCost: 0 },
  { value: 30, label: 'Menit', coinCost: 0 },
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

  const totalCost = calculateCoinCost(questionCount, difficulty);

  return (
    <div className="space-y-6">
      {/* ── Jumlah Soal ─────────────────────────────────────── */}
      <SettingSection
        icon={<Hash size={24} className="text-neo-blue" strokeWidth={3} />}
        title="Jumlah Soal"
      >
        <div className="grid grid-cols-3 gap-3 md:gap-4">
          {QUESTION_PRESETS.map((p) => (
            <OptionCardSelectable
              key={p.value}
              value={p.value}
              label={p.label}
              selected={questionCount === p.value}
              onClick={() => {
                setQuestionCount(p.value);
              }}
              disabled={disabled}
              activeColor="bg-neo-blue"
              coinCost={p.coinCost}
            />
          ))}
        </div>
        <CustomInput
          value={questionCount}
          onChange={(v) => {
            setQuestionCount(v);
          }}
          disabled={disabled}
          placeholder="Masukkan jumlah soal..."
          min={1}
          max={50}
          suffix="soal"
          labelPrefix="✏️ Jumlah:"
          isPro={questionCount > 15}
        />
        {questionCount > 15 && (
          <p className="text-[11px] font-bold text-amber-700 flex items-center gap-1 mt-1 ml-1">
            <Gem size={12} className="text-amber-500" />
            Soal berkapasitas besar memotong mulai dari 2 Koin
          </p>
        )}
      </SettingSection>

      {/* ── Tingkat Kesulitan ────────────────────────────────── */}
      <SettingSection
        icon={<Gauge size={24} className="text-neo-orange" strokeWidth={3} />}
        title="Tingkat Kesulitan"
      >
        <div className="grid grid-cols-3 gap-3 md:gap-4">
          {DIFFICULTY_PRESETS.map((p) => (
            <OptionCardSelectable
              key={p.value}
              value={p.value.charAt(0).toUpperCase() + p.value.slice(1)}
              label={p.label}
              selected={difficulty === p.value}
              onClick={() => setDifficulty(p.value)}
              disabled={disabled}
              color={p.color}
              activeColor={p.activeColor}
              coinCost={p.coinCost}
            />
          ))}
        </div>
      </SettingSection>

      {/* ── Waktu Pengerjaan ─────────────────────────────────── */}
      <SettingSection
        icon={<Timer size={24} className="text-neo-purple" strokeWidth={3} />}
        title="Waktu Pengerjaan"
      >
        <div className="grid grid-cols-4 gap-3 md:gap-4">
          {TIME_PRESETS.map((p) => (
            <OptionCardSelectable
              key={p.value}
              value={p.value === 0 ? '∞' : `${p.value}`}
              label={p.label}
              selected={timeLimit === p.value}
              onClick={() => {
                setTimeLimit(p.value);
              }}
              disabled={disabled}
              activeColor="bg-neo-purple text-white"
              coinCost={p.coinCost}
            />
          ))}
        </div>
        <CustomInput
          value={timeLimit}
          onChange={(v) => {
            setTimeLimit(v);
          }}
          disabled={disabled}
          placeholder="Masukkan waktu..."
          min={0}
          max={180}
          suffix="menit"
          labelPrefix="✏️ Waktu:"
        />
      </SettingSection>

      {/* ── Estimasi Biaya Koin ─────────────────────────────── */}
      <div className={`rounded-2xl border-4 p-4 transition-all ${
        totalCost > 0
          ? 'border-amber-500 bg-gradient-to-r from-amber-50 to-yellow-50 shadow-[4px_4px_0px_#B45309]'
          : 'border-black bg-neo-green/20 shadow-[4px_4px_0px_#000]'
      }`}>
        <div className="flex items-center justify-between">
          <span className="font-black text-sm uppercase tracking-widest text-gray-600">Estimasi Biaya</span>
          <div className="flex items-center gap-2">
            {totalCost > 0 ? (
              <span className="flex items-center gap-1.5 font-black text-lg text-amber-700">
                <Gem size={18} className="text-amber-500" />
                {totalCost} Koin
              </span>
            ) : (
              <span className="font-black text-lg text-green-700">GRATIS ✨</span>
            )}
          </div>
        </div>
        {totalCost > 0 && (
          <div className="mt-2 text-[11px] font-bold text-amber-600/80 space-y-0.5">
            {questionCount > 15 && <p>• Kuis Besar ({questionCount} soal): 10 Koin</p>}
            {difficulty === 'sulit' && <p>• Tingkat Sulit: 2 Koin</p>}
          </div>
        )}
      </div>
    </div>
  );
}
