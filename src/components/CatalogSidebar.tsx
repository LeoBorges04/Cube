import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search, SlidersHorizontal, X } from 'lucide-react';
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
  const [showFilters, setShowFilters] = useState(false);

  const stageCases = CASES_BY_STAGE[activeStage];
  const categories = useMemo(() => getCategoriesForStage(activeStage), [activeStage]);

  const masteredInStage = useMemo(
    () => stageCases.filter((c) => masteredIds.has(c.id)).length,
    [stageCases, masteredIds]
  );

  const activeFilterCount =
    (categoryFilter !== 'ALL' ? 1 : 0) + (masteryFilter !== 'ALL' ? 1 : 0);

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

      {/* Slim integrated mastery track */}
      <div
        className="progress-slim-wrap"
        title={`${masteredInStage} de ${stageCases.length} casos ${activeStage} dominados`}
      >
        <div
          className={`progress-bar-fill stage-${activeStage.toLowerCase()}`}
          style={{ width: `${(masteredInStage / stageCases.length) * 100}%` }}
        />
      </div>

      <div className="catalog-filters">
        <div className="search-bar-row">
          <div className="search-input-wrap">
            <Search size={14} className="search-icon" />
            <input
              id="catalog-search"
              name="catalogSearch"
              type="text"
              placeholder={`Buscar em ${activeStage}...`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="search-input"
            />
            {query && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setQuery('')}
                aria-label="Limpar busca"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            className={`filter-toggle-btn ${showFilters || activeFilterCount > 0 ? 'active' : ''}`}
            onClick={() => setShowFilters((v) => !v)}
            title="Filtrar por categoria ou domínio"
            aria-label="Filtros"
          >
            <SlidersHorizontal size={14} />
            {activeFilterCount > 0 && <span className="filter-dot">{activeFilterCount}</span>}
          </button>
        </div>

        {showFilters && (
          <div className="filter-row">
            <select
              id="category-filter"
              name="categoryFilter"
              className="category-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filtrar por categoria"
            >
              <option value="ALL">Todas categorias</option>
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
        )}
      </div>

      <div className="catalog-list">
        {grouped.length === 0 ? (
          <div className="empty-state">Nenhum caso encontrado.</div>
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
                      <CaseDiagramSVG cfopCase={c} size={54} />
                      <div className="case-card-info">
                        <div className="case-card-top">
                          <span className="case-code">{c.code}</span>
                          {isMastered && <CheckCircle2 size={13} className="mastered-icon" />}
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
