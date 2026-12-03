import { useEffect, useState } from "react";
import type { JlptLevel, VocabularyDeck } from "../data/decks";
import { getDeckStats } from "../domain/deckStats";
import type { StudyState } from "../domain/studyState";

type DeckListProps = {
  decks: VocabularyDeck[];
  studyState: StudyState;
  onStart: (deck: VocabularyDeck) => void;
  onView: (deck: VocabularyDeck) => void;
  onReset: (deck: VocabularyDeck) => void;
};

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit"
});

const LEVEL_ORDER: JlptLevel[] = ["N1", "N2", "N3", "N4", "N5", "unknown"];
const LEVEL_LABEL: Record<JlptLevel, string> = {
  N1: "N1",
  N2: "N2",
  N3: "N3",
  N4: "N4",
  N5: "N5",
  unknown: "기타"
};
const COLLAPSE_KEY = "jlpt-helper:collapsed-levels";
const DEFAULT_COLLAPSED: JlptLevel[] = ["N2", "unknown"];

function loadCollapsed(): JlptLevel[] {
  try {
    const raw = localStorage.getItem(COLLAPSE_KEY);
    return raw ? (JSON.parse(raw) as JlptLevel[]) : DEFAULT_COLLAPSED;
  } catch {
    return DEFAULT_COLLAPSED;
  }
}

export function groupDecksByLevel(decks: VocabularyDeck[]) {
  return LEVEL_ORDER.map((level) => ({
    level,
    decks: decks.filter((deck) => (deck.jlptLevel ?? "unknown") === level)
  })).filter((group) => group.decks.length > 0);
}

export function DeckList({
  decks,
  studyState,
  onStart,
  onView,
  onReset
}: DeckListProps) {
  const [collapsed, setCollapsed] = useState<JlptLevel[]>(loadCollapsed);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, JSON.stringify(collapsed));
    } catch {
      // 저장이 막힌 브라우저에서는 접힘 상태만 기억하지 않는다.
    }
  }, [collapsed]);

  function toggleLevel(level: JlptLevel) {
    setCollapsed((current) =>
      current.includes(level)
        ? current.filter((item) => item !== level)
        : [...current, level]
    );
  }

  return (
    <main className="app-shell" data-screen-label="01 Deck List">
      <header className="app-header">
        <div>
          <p className="eyebrow">Vocabulary decks</p>
          <h1>JLPT Helper</h1>
        </div>
        <span className="header-badge">{decks.length} decks</span>
      </header>

      {decks.length === 0 ? (
        <section className="empty-state">
          <h2>아직 단어장이 없습니다</h2>
          <p>단어 묶음을 코드 데이터로 추가하면 여기에서 바로 학습할 수 있습니다.</p>
        </section>
      ) : (
        <div className="level-groups">
          {groupDecksByLevel(decks).map((group) => {
            const isCollapsed = collapsed.includes(group.level);
            const totals = group.decks.reduce(
              (sum, deck) => {
                const stats = getDeckStats(deck, studyState);
                return {
                  words: sum.words + stats.totalWords,
                  checked: sum.checked + stats.checkedWords
                };
              },
              { words: 0, checked: 0 }
            );
            const listId = `level-${group.level}`;

            return (
              <section className="level-group" key={group.level}>
                <button
                  className="level-toggle"
                  type="button"
                  aria-expanded={!isCollapsed}
                  aria-controls={listId}
                  onClick={() => toggleLevel(group.level)}
                >
                  <span className="level-name">{LEVEL_LABEL[group.level]}</span>
                  <span className="level-meta">
                    단어장 {group.decks.length}개 · 못 외운 단어 {totals.checked}/{totals.words}
                  </span>
                  <span className="level-chevron" aria-hidden="true" />
                </button>
                {isCollapsed ? null : (
                  <div
                    className="deck-list"
                    id={listId}
                    aria-label={`${LEVEL_LABEL[group.level]} 단어장 목록`}
                  >
                    {group.decks.map((deck) => {
                      const stats = getDeckStats(deck, studyState);
                      const canStudy = stats.checkedWords > 0;
                      const allMemorized = stats.totalWords > 0 && !canStudy;
                      const memorizedPercent =
                        stats.totalWords === 0
                          ? 0
                          : Math.round((stats.memorizedWords / stats.totalWords) * 100);
          
                      return (
                        <article
                          className={`deck-card ${allMemorized ? "deck-card-cleared" : ""}`}
                          key={deck.id}
                        >
                          <button
                            className="deck-card-main"
                            type="button"
                            onClick={() => canStudy && onStart(deck)}
                            aria-disabled={!canStudy}
                          >
                            <span className="deck-title-row">
                              <span className="deck-title">{deck.title}</span>
                              {allMemorized ? (
                                <span className="cleared-badge">완료</span>
                              ) : null}
                            </span>
                            {deck.description ? (
                              <span className="deck-description">{deck.description}</span>
                            ) : null}
                            <span className="deck-meta">
                              총 {stats.totalWords}개 · 못 외운 단어 {stats.checkedWords}개
                            </span>
                            {stats.lastStudiedAt ? (
                              <span className="deck-meta">
                                최근 학습 {dateFormatter.format(new Date(stats.lastStudiedAt))}
                              </span>
                            ) : null}
                            <span
                              className="deck-progress"
                              aria-label={`외운 단어 ${memorizedPercent}%`}
                            >
                              <span style={{ width: `${memorizedPercent}%` }} />
                            </span>
                          </button>
          
                          {canStudy ? (
                            <div className="deck-card-actions">
                              <button
                                className="primary-button"
                                type="button"
                                onClick={() => onStart(deck)}
                              >
                                학습하기
                              </button>
                              <button
                                className="secondary-button"
                                type="button"
                                onClick={() => onView(deck)}
                              >
                                단어장 보기
                              </button>
                            </div>
                          ) : (
                            <div className="deck-reset">
                              <span>모든 단어를 외웠습니다</span>
                              <div className="deck-reset-actions">
                                <button
                                  className="secondary-button"
                                  type="button"
                                  onClick={() => onView(deck)}
                                >
                                  단어장 보기
                                </button>
                                <button
                                  className="secondary-button"
                                  type="button"
                                  onClick={() => onReset(deck)}
                                >
                                  처음부터 외우기
                                </button>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
