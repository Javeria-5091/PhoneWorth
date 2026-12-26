/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calculator,
  GitCompare,
  MessageSquare,
  Search,
  Settings2,
} from 'lucide-react';
import { fetchOptions, getSavedApiUrl, saveApiUrl } from './lib/api';
import { createSessionId } from './lib/format';
import { SettingsModal } from './components/SettingsModal';
import { EstimatePage } from './pages/EstimatePage';
import { ComparePage } from './pages/ComparePage';
import { RecommendPage } from './pages/RecommendPage';
import { MarketPage } from './pages/MarketPage';
import { ChatPage } from './pages/ChatPage';
import type { ChatMessage, OptionsMap, Phone, TabId } from './types';

interface NavTab {
  id: TabId;
  label: string;
  icon: typeof Calculator;
}

const NAV_TABS: NavTab[] = [
  { id: 'estimate', label: 'Estimate', icon: Calculator },
  { id: 'compare', label: 'Compare', icon: GitCompare },
  { id: 'recommend', label: 'Recommend', icon: Search },
  { id: 'market', label: 'Market', icon: BarChart3 },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('estimate');
  const [apiUrl, setApiUrl] = useState<string>(() => getSavedApiUrl());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [options, setOptions] = useState<OptionsMap>({});
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const [prefillPhone, setPrefillPhone] = useState<{ phone: Phone; key: number } | null>(null);

  // Chat state kept alive across tab switches for the session
  const [chatSessionId, setChatSessionId] = useState<string>(() => createSessionId());
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const loadOptions = useCallback(async (url: string) => {
    if (!url) {
      setOptions({});
      setOptionsError(null);
      return;
    }
    setIsLoadingOptions(true);
    setOptionsError(null);
    try {
      const data = await fetchOptions(url);
      setOptions(data && typeof data === 'object' ? data : {});
    } catch (err) {
      setOptions({});
      setOptionsError(
        err instanceof Error
          ? err.message
          : 'Could not load brand and model options from /options.'
      );
    } finally {
      setIsLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    void loadOptions(apiUrl);
  }, [apiUrl, loadOptions]);

  function handleSaveApiUrl(cleanUrl: string, loadedOptions?: OptionsMap) {
    const saved = saveApiUrl(cleanUrl);
    setApiUrl(saved);
    if (loadedOptions) {
      setOptions(loadedOptions);
      setOptionsError(null);
    } else if (!saved) {
      setOptions({});
      setOptionsError(null);
    }
  }

  function handleEstimateOption(phone: Phone) {
    setPrefillPhone({ phone, key: Date.now() });
    setActiveTab('estimate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleResetChat() {
    setChatMessages([]);
    setChatSessionId(createSessionId());
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('estimate')}
            className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent rounded"
          >
            PhoneWorth
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 h-full"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
                      ? 'text-ink'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      className="absolute bottom-0 inset-x-0 h-0.5 bg-accent rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-ink bg-white border border-line-strong hover:bg-canvas rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Settings2 className="w-4 h-4 text-ink-secondary shrink-0" aria-hidden="true" />
              <span>API Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        {activeTab === 'estimate' && (
          <EstimatePage
            apiUrl={apiUrl}
            options={options}
            optionsError={optionsError}
            isLoadingOptions={isLoadingOptions}
            onRetryOptions={() => void loadOptions(apiUrl)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            prefillPhone={prefillPhone}
          />
        )}

        {activeTab === 'compare' && (
          <ComparePage
            apiUrl={apiUrl}
            options={options}
            optionsError={optionsError}
            isLoadingOptions={isLoadingOptions}
            onRetryOptions={() => void loadOptions(apiUrl)}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}

        {activeTab === 'recommend' && (
          <RecommendPage
            apiUrl={apiUrl}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onEstimateOption={handleEstimateOption}
          />
        )}

        {activeTab === 'market' && (
          <MarketPage
            apiUrl={apiUrl}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}

        {activeTab === 'chat' && (
          <ChatPage
            messages={chatMessages}
            setMessages={setChatMessages}
            sessionId={chatSessionId}
            onResetSession={handleResetChat}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-white mb-[60px] md:mb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
          <span>Estimates come from synthetic data.</span>
          <span>PhoneWorth · Pakistan used smartphone pricing</span>
        </div>
      </footer>

      {/* Mobile Bottom Tab Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[60px] bg-white border-t border-line grid grid-cols-5"
      >
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full px-1">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* API Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        currentApiUrl={apiUrl}
        onClose={() => setIsSettingsOpen(false)}
        onSaveUrl={handleSaveApiUrl}
      />
    </div>
  );
}
