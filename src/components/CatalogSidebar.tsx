import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { CFOPCase, StageKey } from '../cube/types';
import { CASES_BY_STAGE, getCategoriesForStage } from '../data';
import { CaseDiagramSVG } from './CaseDiagramSVG';

interface CatalogSidebarProps {
  activeStage: StageKey;
  selectedCaseId: string;
  masteredIds: Set<string>;
  onSelectStage: (stage: StageKey) => void;
  onSelectCase: (cfopCase: CFOPCase) => void;
}

const STAGES: { key: StageKey; label: string; count: number; accent: string }[] = [
  { key: 'F2L', label: 'F2L', count: 41, accent: 'stage-f2l' },
  { key: 'OLL', label: 'OLL', count: 57, accent: 'stage-oll' },
  { key: 'PLL', label: 'PLL', count: 21, accent: 'stage-pll' },
];

export const CatalogSidebar: React.FC<CatalogSidebarProps> = ({
  activeStage,
  selectedCaseId,
  masteredIds,
  onSelectStage,
  onSelectCase,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [masteryFilter, setMasteryFilter] = useState<'ALL' | 'PENDING' | 'MASTERED'>('ALL');

  const stageCases = CASES_BY_STAGE[activeStage];
  const categories = useMemo(() => getCategoriesForStage(activeStage), [activeStage]);

  const masteredInStage = useMemo(
    () => stageCases.filter((c) => masteredIds.has(c.id)).length,
    [stageCases, masteredIds]
  );

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stageCases.filter((c) => {
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (masteryFilter === 'MASTERED' && !masteredIds.has(c.id)) return false;
      if (masteryFilter === 'PENDING' && masteredIds.has(c.id)) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.algorithms.some((a) => a.notation.toLowerCase().includes(q))
      );
    });
  }, [stageCases, categoryFilter, masteryFilter, masteredIds, query]);

  // Group filtered cases by category preserving PDF order
  const grouped = useMemo(() => {
    const map = new Map<string, CFOPCase[]>();
    for (const c of filteredCases) {
      const list = map.get(c.category) ?? [];
      list.push(c);
      map.set(c.category, list);
    }
    return Array.from(map.entries());
  }, [filteredCases]);

  const handleStageClick = (st: StageKey) => {
    setCategoryFilter('ALL');
    setQuery('');
    onSelectStage(st);
  };

  return (
    <aside className="catalog-sidebar">
      <div className="stage-tabs">
        {STAGES.map((st) => (
          <button
            key={st.key}
            type="button"
            className={`stage-tab ${st.accent} ${activeStage === st.key ? 'active' : ''}`}
            onClick={() => handleStageClick(st.key)}
          >
            <span className="stage-tab-label">{st.label}</span>
            <span className="stage-tab-count">{st.count}</span>
          </button>
        ))}
      </div>

      <div className="progress-mini">
        <div className="progress-mini-header">
          <span>Progresso {activeStage}</span>
          <strong>
            {masteredInStage} / {stageCases.length}
          </strong>
        </div>
        <div className="progress-bar-track">
          <div
            className={`progress-bar-fill stage-${activeStage.toLowerCase()}`}
            style={{ width: `${(masteredInStage / stageCases.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="catalog-filters">
        <div className="search-input-wrap">
          <Search size={15} className="search-icon" />
          <input
            id="catalog-search"
            name="catalogSearch"
            type="text"
            placeholder="Buscar caso, nome ou alg..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-row">
          <select
            id="category-filter"
            name="categoryFilter"
            className="category-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar por categoria"
          >
            <option value="ALL">Todas as categorias ({stageCases.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            id="mastery-filter"
            name="masteryFilter"
            className="mastery-select"
            value={masteryFilter}
            onChange={(e) => setMasteryFilter(e.target.value as 'ALL' | 'PENDING' | 'MASTERED')}
            aria-label="Filtrar por domínio"
          >
            <option value="ALL">Todos</option>
            <option value="PENDING">Pendentes</option>
            <option value="MASTERED">Dominados</option>
          </select>
        </div>
      </div>

      <div className="catalog-list">
        {grouped.length === 0 ? (
          <div className="empty-state">Nenhum caso encontrado com esse filtro.</div>
        ) : (
          grouped.map(([category, cases]) => (
            <div key={category} className="category-group">
              <div className="category-header">
                <span>{category}</span>
                <span className="category-count">{cases.length}</span>
              </div>
              <div className="case-grid">
                {cases.map((c) => {
                  const isSelected = c.id === selectedCaseId;
                  const isMastered = masteredIds.has(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`case-card ${isSelected ? 'selected' : ''} ${
                        isMastered ? 'mastered' : ''
                      }`}
                      onClick={() => onSelectCase(c)}
                    >
                      <CaseDiagramSVG cfopCase={c} size={58} />
                      <div className="case-card-info">
                        <div className="case-card-top">
                          <span className="case-code">{c.code}</span>
                          {isMastered && <CheckCircle2 size={14} className="mastered-icon" />}
                        </div>
                        <span className="case-name">{c.name}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};

