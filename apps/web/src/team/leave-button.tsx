import { useTranslation } from 'react-i18next';
import { useUser } from '@/auth/user';
import { ConfirmButton } from '@/components/confirm-button';
import { ErrorMessage } from '@/components/form';
import { useLeave } from './team';

export const LeaveButton = ({ businessId }: { businessId: string }) => {
  const { t } = useTranslation();
  const { data: user } = useUser();
  const leave = useLeave(businessId, user?.id ?? '');

  return (
    <>
      <ConfirmButton
        label={t('team.leave')}
        question={t('team.leaveQuestion')}
        isPending={leave.isPending}
        onConfirm={() => {
          leave.mutate();
        }}
      />
      <ErrorMessage error={leave.error} />
    </>
  );
};
