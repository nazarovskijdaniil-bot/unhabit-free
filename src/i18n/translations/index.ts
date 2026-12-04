import type { LanguageCode } from '../languages';
import type { Dict } from '../types';
import en from './en';
import ru from './ru';
import es from './es';
import pt from './pt';
import de from './de';
import fr from './fr';
import it from './it';
import nl from './nl';
import pl from './pl';
import uk from './uk';
import tr from './tr';
import ar from './ar';
import hi from './hi';
import id from './id';
import vi from './vi';
import th from './th';
import ja from './ja';
import ko from './ko';
import zh from './zh';
import zhTW from './zh-TW';
import fa from './fa';
import he from './he';
import sv from './sv';
import ro from './ro';

export const translations: Record<LanguageCode, Partial<Dict>> = {
  en, ru, es, pt, de, fr, it, nl, pl, uk, tr, ar,
  hi, id, vi, th, ja, ko, zh, 'zh-TW': zhTW, fa, he, sv, ro,
};

export { en };
export type { Dict };