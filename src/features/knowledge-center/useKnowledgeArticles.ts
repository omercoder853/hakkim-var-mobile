import { useCallback, useEffect, useState } from 'react';

import { loadKnowledgeArticles, type KnowledgeArticle } from './articles';

export function useKnowledgeArticles() {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    setIsLoading(true);
    setError(null);
    void loadKnowledgeArticles()
      .then(setArticles)
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Lütfen tekrar deneyin.');
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    let isMounted = true;

    void loadKnowledgeArticles()
      .then((loadedArticles) => {
        if (isMounted) {
          setArticles(loadedArticles);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : 'Lütfen tekrar deneyin.');
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return { articles, isLoading, error, reload };
}
