import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

/** Sets the browser tab title, e.g. "Events · LASUSTECH Campus Events". */
export function useDocumentTitle(title?: string | null) {
  const { t } = useTranslation();
  const appName = t('meta.appName');
  useEffect(() => {
    document.title = title ? `${title} · ${appName}` : appName;
  }, [title, appName]);
}
