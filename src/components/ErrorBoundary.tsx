import { Component, type ReactNode } from 'react';
import { useLanguageStore } from '../store/languageStore';
import { translations } from '../i18n/translations';

interface Props { children: ReactNode }
interface State { hasError: boolean; message?: string }

function tr(phrase: string): string {
  const lang = useLanguageStore.getState().language;
  return translations[lang]?.[phrase] ?? translations.en[phrase] ?? phrase;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }
  componentDidCatch(error: Error) {
    console.error('App error boundary:', error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
          <h1 className="text-xl font-bold">{tr('Something went wrong')}</h1>
          <p className="text-sm text-slate-500 max-w-sm">{this.state.message}</p>
          <button onClick={() => window.location.reload()} className="px-4 py-2 rounded-xl bg-brand-400 text-slate-950 font-medium">{tr('Reload')}</button>
        </div>
      );
    }
    return this.props.children;
  }
}