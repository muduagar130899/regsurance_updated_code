import nspell from 'nspell';
import levenshtein from 'fast-levenshtein';

const DOMAIN_TERMS = ['Glass', 'Steel', 'Plastic', 'Paper', 'Aluminium'];
const EXCLUDE_FIELDS = ['sku', 'sku code', 'product id', 'email', 'id'];

export function hybridCorrectWord(word: string, correctWord: (word: string) => string, domainList: string[]): string {
  for (let k = 0; k < domainList.length; ++k) {
    if (word.toLowerCase() === domainList[k].toLowerCase()) return domainList[k];
  }
  const closest = domainList
    .map((k) => ({ k, d: levenshtein.get(word.toLowerCase(), k.toLowerCase()) }))
    .sort((a, b) => a.d - b.d)[0];
  if (closest && closest.d <= 2) return closest.k;
  return correctWord(word);
}

export const createSpellChecker = (dict: any) => {
  const spell = nspell(dict);
  let dictWords: string[] = [];
  if (dict && dict.words && typeof dict.words === 'object') {
    try {
      dictWords = Object.keys(dict.words);
    } catch (ex) {
      dictWords = [];
    }
  }
  function correctWord(word: string): string {
    if (spell.correct(word)) return word;
    const suggestions = spell.suggest(word);
    if (suggestions.length > 0) return suggestions[0];
    if (dictWords.length === 0) return word;
    const closest = dictWords
      .map((w) => ({ w, dist: levenshtein.get(word.toLowerCase(), w.toLowerCase()) }))
      .filter((p) => p.dist <= 2)
      .sort((a, b) => a.dist - b.dist)[0];
    return closest ? closest.w : word;
  }
  return correctWord;
};

export const cleanJson = (data: any, correctWord: (word: string) => string, parentKey = ''): any => {
  if (typeof data === 'string') {
    if (parentKey && EXCLUDE_FIELDS.some((ex) => parentKey.toLowerCase().includes(ex))) {
      return data;
    }
    return data.split(/(\W+)/).map((piece) => {
      if (/^\w+$/.test(piece)) {
        return hybridCorrectWord(piece, correctWord, DOMAIN_TERMS);
      }
      return piece;
    }).join('');
  }
  if (Array.isArray(data)) {
    return data.map((item) => cleanJson(item, correctWord, parentKey));
  }
  if (data && typeof data === 'object') {
    const cleaned: any = {};
    Object.keys(data).forEach((key) => {
      cleaned[key] = cleanJson(data[key], correctWord, key);
    });
    return cleaned;
  }
  return data;
};
