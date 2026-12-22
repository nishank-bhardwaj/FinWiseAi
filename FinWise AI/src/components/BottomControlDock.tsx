import { useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { formatCurrency } from '../engine/financeMath';
import type {
  CameraPreset,
  CurrencyCode,
  ScenarioInput,
  ScenarioType,
} from '../types/finance';

interface BottomControlDockProps {
  scenario: ScenarioInput;
  presets: ScenarioInput[];
  currency: CurrencyCode;
  cameraPreset: CameraPreset;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onChangeCamera: (preset: CameraPreset) => void;
  onSelectPreset: (preset: ScenarioInput) => void;
  onUpdateScenario: (patch: Partial<ScenarioInput>) => void;
  onSaveSnapshot: () => void;
  justSaved: boolean;
}

const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'horizon', label: '12-Mo Arc' },
  { id: 'core', label: 'Health Core' },
  { id: 'tactical', label: 'Top Split' },
];

const SCENARIO_TYPES: Array<{ id: ScenarioType; label: string }> = [
  { id: 'emi', label: 'EMI Plan' },
  { id: 'one_time', label: 'One-Time' },
  { id: 'subscription', label: 'Subscription' },
];

export function BottomControlDock({
  scenario,
  presets,
  currency,
  cameraPreset,
  collapsed,
  onToggleCollapse,
  onChangeCamera,
  onSelectPreset,
  onUpdateScenario,
  onSaveSnapshot,
  justSaved,
}: BottomControlDockProps) {
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
  };

  const maxCost = currency === 'INR' ? 150000 : 3000;
  const stepCost = currency === 'INR' ? 1000 : 25;
  const maxSubCost = currency === 'INR' ? 12000 : 250;
  const stepSubCost = currency === 'INR' ? 100 : 5;

  const currentMaxCost = scenario.scenarioType === 'subscription' ? maxSubCost : maxCost;
  const currentStep = scenario.scenarioType === 'subscription' ? stepSubCost : stepCost;

  return (
    <div className="visual-controls-card">
      <div className="visual-overlay-card overflow-hidden shadow-2xl">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onToggleCollapse();
          }}
          aria-expanded={!collapsed}
          className="flex w-full items-center justify-between gap-3 border-b border-white/10 px-3.5 py-3 text-left text-xs font-medium text-slate-300 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400"
        >
          <span className="whitespace-nowrap">
            {collapsed ? 'Show Controls (H)' : 'Hide Controls (H)'}
          </span>
          {collapsed ? (
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 shrink-0" />
          )}
        </button>

        <div
          aria-hidden={collapsed}
          inert={collapsed}
          className={`visual-controls-content ${collapsed ? 'is-collapsed' : ''}`}
        >
          <div className="visual-controls-content-inner">
            <div className="space-y-3 p-3.5">
              <div className="space-y-3 border-b border-white/10 pb-3">
                <div className="visual-control-presets flex flex-col gap-1.5">
                  {presets.map((preset) => {
                    const active = scenario.title === preset.title;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onSelectPreset(preset);
                        }}
                        className={`min-h-9 min-w-0 rounded-lg border px-2.5 py-1.5 text-left text-xs leading-tight font-medium whitespace-normal transition-colors duration-200 cursor-pointer ${
                          active
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/45'
                            : 'bg-white/[0.03] text-slate-300 border-transparent hover:bg-white/[0.07] hover:text-white'
                        }`}
                      >
                        {preset.title}
                      </button>
                    );
                  })}
                </div>

                <div className="visual-control-cameras grid grid-cols-4 gap-1 rounded-lg border border-white/10 bg-[#090E1A]/80 p-1">
                  {CAMERA_OPTIONS.map((cam) => {
                    const active = cameraPreset === cam.id;
                    return (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onChangeCamera(cam.id);
                        }}
                        className={`min-w-0 rounded-md px-1 py-1.5 text-center text-[10px] leading-tight font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                          active
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                        }`}
                      >
                        {cam.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={muted ? 'Unmute UI & 3D audio' : 'Mute UI & 3D audio'}
                    title={muted ? 'Unmute audio feedback' : 'Mute audio feedback'}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSaveChime();
                      onSaveSnapshot();
                    }}
                    className="inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.08] cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{justSaved ? 'Saved' : 'Save Snapshot'}</span>
                  </button>
                </div>
              </div>

              <div className="visual-control-settings flex flex-col gap-3">
                <div className="min-w-0 space-y-2">
                  <div className="text-xs font-medium text-slate-400">Commitment Type</div>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-[#090E1A]/80 p-1">
                    {SCENARIO_TYPES.map((st) => {
                      const active = scenario.scenarioType === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            const patch: Partial<ScenarioInput> = { scenarioType: st.id };
                            if (st.id === 'subscription' && scenario.totalCost > maxSubCost) {
                              patch.totalCost = currency === 'INR' ? 1800 : 40;
                              patch.downPayment = 0;
                            } else if (
                              st.id !== 'subscription' &&
                              scenario.totalCost < 2500 &&
                              currency === 'INR'
                            ) {
                              patch.totalCost = 45000;
                              patch.downPayment = 9000;
                            }
                            onUpdateScenario(patch);
                          }}
                          className={`min-w-0 rounded-md px-1 py-1.5 text-[10px] leading-tight font-medium transition-colors duration-200 cursor-pointer ${
                            active
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">
                      {scenario.scenarioType === 'subscription' ? 'Monthly Fee' : 'Purchase Cost'}
                    </span>
                    <span className="font-mono-tabular font-medium text-white">
                      {formatCurrency(scenario.totalCost, currency)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={currentStep}
                    max={currentMaxCost}
                    step={currentStep}
                    value={Math.min(scenario.totalCost, currentMaxCost)}
                    onChange={(e) => {
                      soundEngine.playSliderStep();
                      const nextCost = Number(e.target.value);
                      onUpdateScenario({
                        totalCost: nextCost,
                        downPayment: Math.min(scenario.downPayment, nextCost),
                      });
                    }}
                    aria-label="Purchase or Monthly Cost"
                    className="finwise-slider w-full"
                  />
                </div>

                {scenario.scenarioType === 'emi' ? (
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-400">Down Payment</span>
                      <span className="font-mono-tabular font-medium text-white">
                        {formatCurrency(scenario.downPayment, currency)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={scenario.totalCost}
                      step={currentStep}
                      value={Math.min(scenario.downPayment, scenario.totalCost)}
                      onChange={(e) => {
                        soundEngine.playSliderStep();
                        onUpdateScenario({ downPayment: Number(e.target.value) });
                      }}
                      aria-label="Down Payment"
                      className="finwise-slider w-full"
                    />
                  </div>
                ) : (
                  <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#090E1A]/80 px-3 py-2 text-xs">
                    <span className="text-slate-400">
                      {scenario.scenarioType === 'subscription' ? 'Annualized' : 'Immediate'}
                    </span>
                    <span className="font-mono-tabular font-semibold text-amber-300">
                      {scenario.scenarioType === 'subscription'
                        ? formatCurrency(scenario.totalCost * 12, currency)
                        : formatCurrency(scenario.totalCost, currency)}
                    </span>
                  </div>
                )}

                {scenario.scenarioType === 'emi' ? (
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-400">EMI Tenure</span>
                      <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
                        <span className="font-mono-tabular font-medium text-white">
                          {scenario.tenureMonths} mo · {scenario.annualInterestRate}% APR
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            onUpdateScenario({
                              annualInterestRate: scenario.annualInterestRate === 0 ? 13.5 : 0,
                            });
                          }}
                          className="rounded border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-mono-tabular text-slate-300 transition-colors hover:bg-white/[0.08] cursor-pointer"
                          title="Toggle 0% No-Cost EMI vs 13.5% Standard APR"
                        >
                          {scenario.annualInterestRate === 0 ? '0% APR' : '13.5%'}
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      step={1}
                      value={scenario.tenureMonths}
                      onChange={(e) => {
                        soundEngine.playSliderStep();
                        onUpdateScenario({ tenureMonths: Number(e.target.value) });
                      }}
                      aria-label="EMI Tenure Months"
                      className="finwise-slider w-full"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
