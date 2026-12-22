import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { BottomControlDock } from '../components/BottomControlDock';
import { KpiStrip } from '../components/KpiStrip';
import { WorkspaceDrawer } from '../components/WorkspaceDrawer';
import { useFinance } from '../context/FinanceContext';
import { FinWiseScene } from '../scene/FinWiseScene';
import type { CameraPreset, Hovered3DTarget, WorkspaceTab } from '../types/finance';

export function VisualPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const {
    profile,
    effectiveProfile,
    effectiveExpenses,
    totalIncomeFromSources,
    savedSimulations,
    scenario,
    activePresets,
    simulation,
    justSavedSnapshot,
    analysis,
    isAnalyzing,
    analysisError,
    chatMessages,
    isChatting,
    chatError,
    updateProfile,
    switchCurrency,
    addExpense,
    toggleExpense,
    deleteExpense,
    updateScenario,
    setScenario,
    selectPreset,
    saveSnapshot,
    deleteSimulation,
    runAiAnalysis,
    sendChat,
    resetDefaults,
  } = useFinance();

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<Hovered3DTarget | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<Hovered3DTarget | null>(null);

  // Keyboard shortcuts: H toggles bottom dock, Escape closes drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';
      if (isInput) return;

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        setActiveTab(null);
        setSelectedTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelect3DTarget = useCallback((target: Hovered3DTarget) => {
    setSelectedTarget(target);
    if (target.kind === 'subscriptions') {
      setActiveTab('expenses');
    } else if (target.kind === 'purchase') {
      setActiveTab('compare');
    } else if (target.kind === 'core') {
      setCameraPreset('core');
    } else if (target.kind === 'goal') {
      setActiveTab('profile');
    }
  }, []);

  const handleRunAnalysisFromDrawer = useCallback(() => {
    setActiveTab('advisor');
    void runAiAnalysis();
  }, [runAiAnalysis]);

  const handleSignOut = useCallback(() => {
    void logout().then(() => {
      navigate('/login', { replace: true });
    });
  }, [logout, navigate]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090E1A] text-slate-100 select-none">
      {/* Full-Viewport 3D Financial Observatory */}
      <FinWiseScene
        simulation={simulation}
        profile={effectiveProfile}
        expenses={effectiveExpenses}
        scenario={scenario}
        cameraPreset={cameraPreset}
        selectedMonthIndex={selectedTarget?.monthIndex ?? null}
        onHoverTarget={setHoveredTarget}
        onSelectTarget={handleSelect3DTarget}
      />

      {/* Top-Left Compact KPI Strip connected to live Home data + active scenario */}
      <KpiStrip
        metrics={simulation.metrics}
        currency={profile.currency}
        hoveredTarget={hoveredTarget}
        selectedTarget={selectedTarget}
        onClearSelection={() => setSelectedTarget(null)}
      />

      {/* Slide-Over Workspace Drawer triggered by clicking 3D elements */}
      <WorkspaceDrawer
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        profile={profile}
        userEmail={user?.email ?? null}
        totalIncomeFromSources={totalIncomeFromSources}
        expenses={effectiveExpenses.filter((e) => !e.id.startsWith('loan-emi-'))}
        scenario={scenario}
        metrics={simulation.metrics}
        comparisons={simulation.comparisons}
        savedSimulations={savedSimulations}
        analysis={analysis}
        isAnalyzing={isAnalyzing}
        analysisError={analysisError}
        chatMessages={chatMessages}
        isChatting={isChatting}
        chatError={chatError}
        onAddExpense={addExpense}
        onToggleExpense={toggleExpense}
        onDeleteExpense={deleteExpense}
        onApplyScenario={setScenario}
        onApplyAlternative={updateScenario}
        onRunAnalysis={handleRunAnalysisFromDrawer}
        onSendChat={(text) => void sendChat(text)}
        onUpdateProfile={updateProfile}
        onSwitchCurrency={switchCurrency}
        onDeleteSimulation={deleteSimulation}
        onResetDefaults={resetDefaults}
        onSignOut={handleSignOut}
      />

      {/* Collapsible right-side Scenario & Camera Control Dock (Mode Controls H) */}
      <BottomControlDock
        scenario={scenario}
        presets={activePresets}
        currency={profile.currency}
        cameraPreset={cameraPreset}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        onChangeCamera={setCameraPreset}
        onSelectPreset={selectPreset}
        onUpdateScenario={updateScenario}
        onSaveSnapshot={saveSnapshot}
        justSaved={justSavedSnapshot}
      />
    </div>
  );
}
