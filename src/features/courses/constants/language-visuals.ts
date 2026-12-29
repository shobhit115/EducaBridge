export interface LanguageVisual {
  id: string;
  code: string;
  greeting: string;
  symbolSrc: string;
  cardBg: string;
  accentText: string;
  accentBg: string;
  hoverBorder: string;
  ctaHover: string;
}

const LANGUAGE_VISUAL_MAP: Record<string, LanguageVisual> = {
  french: {
    id: "French",
    code: "FR",
    greeting: "Bonjour",
    symbolSrc: "/illustrations/French-symbol.svg",
    cardBg: "bg-[linear-gradient(135deg,#FFFFFF_0%,#F6F9FF_55%,#E8F0FF_100%)]",
    accentText: "text-[#2458CC]",
    accentBg: "bg-[#2458CC]/10",
    hoverBorder: "hover:border-[#2458CC]/45",
    ctaHover: "group-hover:bg-[#2458CC]",
  },
  english: {
    id: "English",
    code: "EN",
    greeting: "Hello",
    symbolSrc: "/illustrations/English-symbol.svg",
    cardBg: "bg-[linear-gradient(135deg,#FFFFFF_0%,#F7F8FC_55%,#E9ECFA_100%)]",
    accentText: "text-[#3730A3]",
    accentBg: "bg-[#3730A3]/10",
    hoverBorder: "hover:border-[#4338CA]/40",
    ctaHover: "group-hover:bg-[#3730A3]",
  },
  german: {
    id: "German",
    code: "DE",
    greeting: "Hallo",
    symbolSrc: "/illustrations/German-symbol.svg",
    cardBg: "bg-[linear-gradient(135deg,#FFFFFF_0%,#FCF9F2_55%,#F6ECD4_100%)]",
    accentText: "text-[#92400E]",
    accentBg: "bg-[#B45309]/10",
    hoverBorder: "hover:border-[#B45309]/40",
    ctaHover: "group-hover:bg-[#92400E]",
  },
  spanish: {
    id: "Spanish",
    code: "ES",
    greeting: "Hola",
    symbolSrc: "/illustrations/spanish-symbol.svg",
    cardBg: "bg-[linear-gradient(135deg,#FFFFFF_0%,#FDF6F6_55%,#FBE5E4_100%)]",
    accentText: "text-[#9F1239]",
    accentBg: "bg-[#BE123C]/10",
    hoverBorder: "hover:border-[#BE123C]/40",
    ctaHover: "group-hover:bg-[#9F1239]",
  },
};

export const FALLBACK_LANGUAGE_VISUAL = {
  code: "LANG",
  greeting: "Welcome",
  symbolSrc: null as string | null,
  cardBg: "bg-[linear-gradient(135deg,#FFFFFF_0%,#F5F8FF_55%,#EBF1FF_100%)]",
  accentText: "text-[#2458CC]",
  accentBg: "bg-[#2458CC]/10",
  hoverBorder: "hover:border-[#2458CC]/40",
  ctaHover: "group-hover:bg-[#2458CC]",
};

export function getLanguageVisual(language?: string | null, fallbackText?: string | null) {
  const combined = `${language ?? ""} ${fallbackText ?? ""}`.trim().toLowerCase();
  if (!combined) return FALLBACK_LANGUAGE_VISUAL;

  if (/\bfrench\b|\bdelf\b|\bdalf\b|\btef\b|\btcf\b/.test(combined)) {
    return LANGUAGE_VISUAL_MAP.french;
  }
  if (/\benglish\b|\bielts\b|\btoefl\b|\bpte\b/.test(combined)) {
    return LANGUAGE_VISUAL_MAP.english;
  }
  if (/\bgerman\b|\bgoethe\b|\btestdaf\b|\bdeutsch\b/.test(combined)) {
    return LANGUAGE_VISUAL_MAP.german;
  }
  if (/\bspanish\b|\bdele\b|\bsiele\b|\bespañol\b/.test(combined)) {
    return LANGUAGE_VISUAL_MAP.spanish;
  }

  return LANGUAGE_VISUAL_MAP[combined] ?? FALLBACK_LANGUAGE_VISUAL;
}
