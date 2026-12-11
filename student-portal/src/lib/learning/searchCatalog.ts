import { TOPIC_NODES } from '@/data/curriculum';
import { CURATED_RESOURCES, CuratedResourceItem } from '@/data/resources';
import { TOPIC_SEARCH_ALIASES } from '@/lib/learning/graph';
import { CONCEPTS } from '@/lib/personalization/concepts';
import type { ConceptDef } from '@/lib/personalization/types';
import { TopicNode } from '@/types/portal';

export interface CatalogSearchResults {
  topics: TopicNode[];
  concepts: ConceptDef[];
  resources: CuratedResourceItem[];
}

/**
 * Canonical client-side search shared by Explore and the Command Palette (⌘K).
 * Matches titles, plain summaries, math symbols, aliases, and Python/NumPy operators.
 * Never sends keystrokes to an LLM.
 */
export function searchCatalog(query: string): CatalogSearchResults {
  const normalized = query.trim().toLowerCase();
  const publishedResources = CURATED_RESOURCES.filter((r) => r.published);

  if (!normalized) {
    return {
      topics: TOPIC_NODES,
      concepts: CONCEPTS,
      resources: publishedResources,
    };
  }

  const topics = TOPIC_NODES.filter((topic) => {
    const aliases = TOPIC_SEARCH_ALIASES[topic.id] ?? [];
    const symbolText = topic.mathSymbols
      .map((s) => `${s.plainEnglish} ${s.meaningInCode}`)
      .join(' ');
    const conceptMatch = CONCEPTS.find((c) => c.topicId === topic.id);
    const haystack = [
      topic.title,
      topic.shortTitle,
      topic.summary,
      ...aliases,
      ...(conceptMatch ? [...conceptMatch.aliases, ...conceptMatch.symbols, ...conceptMatch.operators] : []),
      symbolText,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });

  const concepts = CONCEPTS.filter((concept) => {
    const haystack = [
      concept.name,
      concept.blurb,
      ...concept.aliases,
      ...concept.symbols,
      ...concept.operators,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });

  const resources = publishedResources.filter((res) => {
    const haystack = [
      res.title,
      res.gapAddressed,
      res.provider,
      res.format,
      res.segmentLabel ?? '',
      ...res.conceptIds,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });

  return { topics, concepts, resources };
}
