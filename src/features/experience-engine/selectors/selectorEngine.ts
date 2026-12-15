import {
  SelectorElementSummary,
  SelectorRecord,
  SelectorReliability,
  SelectorStatus,
  SelectorStrategy,
} from '../types/experience-engine.types';

interface Candidate {
  strategy: SelectorStrategy;
  selector: string;
  score: number;
  reason: string;
  value?: string;
}

const generatedClassPattern = /^(Mui|css-|makeStyles-|jss|[A-Za-z]{0,3}[a-z]{0,3}-[a-z0-9]{5,}$)/;
const metadataSelectorPattern = /^([#.[]|[a-z])/i;

const normalizeText = (value: string | null | undefined) =>
  (value ?? '').replace(/\s+/g, ' ').trim();

const cssEscape = (value: string) => {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }

  return value.replace(/[^a-zA-Z0-9_-]/g, (character) =>
    `\\${character.charCodeAt(0).toString(16)} `
  );
};

const escapeAttribute = (value: string) => value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

const hashText = (value: string) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
};

export const createElementSummary = (element: HTMLElement): SelectorElementSummary => {
  return {
    tag: element.tagName.toLowerCase(),
    role: element.getAttribute('role') || element.tagName.toLowerCase(),
    text: null,
  };
};

const uniqueCandidates = (candidates: Candidate[]) => {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    const key = `${candidate.strategy}:${candidate.selector}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
};

export const buildSelectorCandidates = (element: HTMLElement): Candidate[] => {
  const candidates: Candidate[] = [];
  const tag = element.tagName.toLowerCase();
  const id = element.id;
  const ariaLabel = normalizeText(element.getAttribute('aria-label'));
  const name = element.getAttribute('name');
  const stableClass = Array.from(element.classList).find(
    (className) => !generatedClassPattern.test(className)
  );
  const text = normalizeText(element.textContent).slice(0, 80);

  if (id) {
    candidates.push({
      strategy: 'existing-id',
      selector: `#${cssEscape(id)}`,
      score: 95,
      reason: 'Existing ID; verify it remains unique and stable.',
    });
  }

  if (ariaLabel) {
    candidates.push({
      strategy: 'aria-label',
      selector: `[aria-label="${escapeAttribute(ariaLabel)}"]`,
      score: 88,
      reason: 'Existing accessible label; preferred when application text is stable.',
    });
  }

  if (name) {
    candidates.push({
      strategy: 'named-control',
      selector: `${tag}[name="${escapeAttribute(name)}"]`,
      score: 82,
      reason: 'Named control; usually stable but can repeat across repeated forms.',
    });
  }

  if (stableClass) {
    candidates.push({
      strategy: 'stable-class',
      selector: `${tag}.${cssEscape(stableClass)}`,
      score: 62,
      reason: 'Existing class may be stable; generated or semantic changes can break it.',
    });
  }

  if (text && ['button', 'a', 'label', 'h1', 'h2', 'h3'].includes(tag)) {
    candidates.push({
      strategy: 'text-match',
      selector: `${tag}::text-hash(${hashText(text)})`,
      score: 45,
      reason: 'Visible text fallback; translations, duplicate labels, or content changes can break it.',
      value: text,
    });
  }

  const path: string[] = [];
  let current: HTMLElement | null = element;
  while (current && current !== document.body && path.length < 6) {
    const currentElement: HTMLElement = current;
    const currentTag = currentElement.tagName.toLowerCase();
    const siblings = currentElement.parentElement
      ? Array.from<Element>(currentElement.parentElement.children).filter(
          (sibling) => sibling.tagName === currentElement.tagName
        )
      : [];
    const index = currentElement.parentElement ? siblings.indexOf(currentElement) + 1 : 1;
    path.unshift(siblings.length > 1 ? `${currentTag}:nth-of-type(${index})` : currentTag);
    current = currentElement.parentElement;
  }

  candidates.push({
    strategy: 'dom-path',
    selector: path.join(' > '),
    score: 25,
    reason: 'Structural recovery selector only; rerenders and layout changes are likely to break it.',
  });

  return uniqueCandidates(candidates);
};

const queryTextSelector = (element: HTMLElement, candidate: Candidate) => {
  const tag = element.tagName.toLowerCase();
  return Array.from(document.querySelectorAll<HTMLElement>(tag)).filter(
    (match) => normalizeText(match.textContent) === candidate.value
  );
};

export const resolveCandidate = (
  element: HTMLElement,
  candidate: Candidate
): HTMLElement[] => {
  if (candidate.strategy === 'text-match') {
    return queryTextSelector(element, candidate);
  }

  try {
    return Array.from(document.querySelectorAll<HTMLElement>(candidate.selector));
  } catch {
    return [];
  }
};

const reliabilityFor = (score: number): SelectorReliability => {
  if (score >= 80) {
    return 'high';
  }
  if (score >= 55) {
    return 'medium';
  }
  return 'low';
};

export const validateSelector = (
  element: HTMLElement,
  candidate: Candidate,
  route: string,
  generatedAt = new Date().toISOString()
): SelectorRecord => {
  const matches = resolveCandidate(element, candidate);
  let status: SelectorStatus = 'invalid';

  if (candidate.strategy === 'text-match' || metadataSelectorPattern.test(candidate.selector)) {
    status = matches.length === 1 ? 'unique' : matches.length === 0 ? 'missing' : 'ambiguous';
  }

  const matchPenalty = status === 'unique' ? 0 : status === 'missing' ? 50 : 35;
  const score = Math.max(0, candidate.score - matchPenalty);
  const matchReason = status === 'unique'
    ? `${candidate.reason} Found exactly one match.`
    : status === 'missing'
      ? `${candidate.reason} No match is currently available.`
      : `${candidate.reason} Found ${matches.length} matches; do not persist as unique.`;

  return {
    strategy: candidate.strategy,
    selector: candidate.selector,
    route,
    reliability: reliabilityFor(score),
    score,
    reason: matchReason,
    status,
    matchCount: matches.length,
    generatedAt,
    summary: createElementSummary(element),
    fingerprint: `${element.tagName.toLowerCase()}:${element.parentElement?.tagName.toLowerCase() ?? 'root'}`,
  };
};

export const selectElement = (
  element: HTMLElement,
  route: string,
  generatedAt = new Date().toISOString()
): SelectorRecord => {
  const candidates = buildSelectorCandidates(element)
    .map((candidate) => validateSelector(element, candidate, route, generatedAt));
  const uniqueRecords = candidates.filter((record) => record.status === 'unique');

  return (uniqueRecords.length > 0 ? uniqueRecords : candidates)
    .sort((left, right) => right.score - left.score)[0];
};

export const validateSelectorRecord = (
  record: SelectorRecord,
  root: ParentNode = document
) => {
  const matches = resolveSelectorElements(record, root);

  const status: SelectorStatus = matches.length === 1
    ? 'unique'
    : matches.length === 0
      ? 'missing'
      : 'ambiguous';

  return { status, matchCount: matches.length };
};

export const resolveSelectorElements = (
  record: SelectorRecord,
  root: ParentNode = document
) => {
  let matches: HTMLElement[] = [];

  if (record.strategy === 'text-match') {
    const match = record.selector.match(/^([a-z0-9]+)::text-hash\(([a-z0-9]+)\)$/i);
    const tag = match?.[0].match(/^[a-z0-9]+/i)?.[0] ?? '*';
    if (!match) {
      return [];
    }
    matches = Array.from(root.querySelectorAll<HTMLElement>(tag)).filter(
      (element) => hashText(normalizeText(element.textContent).slice(0, 80)) === match[2]
    );
  } else {
    try {
      matches = Array.from(root.querySelectorAll<HTMLElement>(record.selector));
      // Comments saved when a field was a single-line <input> still resolve after it became a <textarea>.
      if (matches.length === 0 && record.strategy === 'dom-path' && /(^|\s)input$/.test(record.selector)) {
        matches = Array.from(
          root.querySelectorAll<HTMLElement>(record.selector.replace(/input$/, 'textarea'))
        );
      }
    } catch {
      return [];
    }
  }
  return matches;
};
