import { useTranslation } from 'react-i18next';
import { Actions } from './page';
import { Button } from './ui/button';

type PagerProps = {
  page: number;
  pageCount: number;
  onShow: (page: number) => void;
};

export const Pager = ({ page, pageCount, onShow }: PagerProps) => {
  const { t } = useTranslation();
  if (pageCount === 1) return null;

  return (
    <>
      <p>{t('common.page', { page, pageCount })}</p>
      <Actions>
        <Button
          variant="outline"
          disabled={page <= 1}
          onClick={() => {
            onShow(page - 1);
          }}
        >
          {t('common.previous')}
        </Button>
        <Button
          variant="outline"
          disabled={page >= pageCount}
          onClick={() => {
            onShow(page + 1);
          }}
        >
          {t('common.next')}
        </Button>
      </Actions>
    </>
  );
};
