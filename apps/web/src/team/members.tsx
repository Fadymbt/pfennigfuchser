import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUser } from '@/auth/user';
import { ConfirmButton } from '@/components/confirm-button';
import { ErrorMessage, Form } from '@/components/form';
import { Actions } from '@/components/page';
import { Panel, Row } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { AccessFields, readAccess } from './access-fields';
import { LeaveButton } from './leave-button';
import {
  type Department,
  type Member,
  useChangeMember,
  useRemoveMember,
} from './team';

type MemberRowProps = {
  businessId: string;
  member: Member;
  departments: Department[];
};

const MemberRow = ({ businessId, member, departments }: MemberRowProps) => {
  const { t } = useTranslation();
  const { data: user } = useUser();
  const [isEditing, setIsEditing] = useState(false);
  const change = useChangeMember(businessId, member.userId);
  const remove = useRemoveMember(businessId);

  const own = departments.filter(({ id }) => member.departmentIds.includes(id));
  // An archived department stays visible for the people who are in it.
  const choices = departments.filter(
    (department) => !department.isArchived || own.includes(department),
  );
  const details = [
    t(`team.roles.${member.role}`),
    ...(departments.length > 1 ? own.map(({ name }) => name) : []),
  ];

  return (
    <Row
      title={member.name}
      text={`${member.email} · ${details.join(', ')}`}
      actions={
        <Button
          variant="outline"
          aria-expanded={isEditing}
          aria-label={
            isEditing ? undefined : t('team.editPerson', { name: member.name })
          }
          onClick={() => {
            setIsEditing(!isEditing);
          }}
        >
          {t(isEditing ? 'common.close' : 'common.edit')}
        </Button>
      }
    >
      {isEditing && (
        <>
          <Form
            submitLabel={t('business.save')}
            isPending={change.isPending}
            error={change.error}
            onSubmit={(_, form) => {
              change.mutate(readAccess(form, choices), {
                onSuccess: () => {
                  setIsEditing(false);
                },
              });
            }}
          >
            <AccessFields value={member} departments={choices} />
          </Form>
          {member.userId === user?.id ? (
            <LeaveButton businessId={businessId} />
          ) : (
            <Actions>
              <ConfirmButton
                label={t('team.remove')}
                question={t('team.removeQuestion', { name: member.name })}
                isPending={remove.isPending}
                onConfirm={() => {
                  remove.mutate(member.userId);
                }}
              />
            </Actions>
          )}
          <ErrorMessage error={remove.error} />
        </>
      )}
    </Row>
  );
};

type MembersProps = {
  businessId: string;
  members: Member[];
  departments: Department[];
};

export const Members = ({ members, ...props }: MembersProps) => {
  const { t } = useTranslation();

  return (
    <Panel title={t('team.members')}>
      {members.map((member) => (
        <MemberRow key={member.userId} member={member} {...props} />
      ))}
    </Panel>
  );
};
