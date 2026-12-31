import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useUser } from '@/auth/user';
import { ConfirmButton } from '@/components/confirm-button';
import { ErrorMessage, Form, SelectField } from '@/components/form';
import { Actions } from '@/components/page';
import { Panel, Row } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { AccessFields, readAccess } from './access-fields';
import { LeaveButton } from './leave-button';
import {
  canSee,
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
    ...(departments.length > 1
      ? member.role === 'owner'
        ? [t('team.everyDepartment')]
        : own.map(({ name }) => name)
      : []),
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

export const Members = ({ businessId, members, departments }: MembersProps) => {
  const { t } = useTranslation();
  // The filter is in the address, so that a filtered list can be shared.
  const [search, setSearch] = useSearchParams();
  const filter = departments.find(({ id }) => id === search.get('department'));
  const shown = filter
    ? members.filter((member) => canSee(member, filter.id))
    : members;

  return (
    <Panel title={t('team.members')}>
      {departments.length > 1 && (
        <SelectField
          label={t('team.filter')}
          name="department"
          value={filter?.id ?? ''}
          options={[
            { value: '', label: t('team.allDepartments') },
            ...departments.map(({ id, name, isArchived }) => ({
              value: id,
              label: isArchived ? `${name} (${t('team.archived')})` : name,
            })),
          ]}
          onValueChange={(department) => {
            setSearch(department ? { department } : {}, { replace: true });
          }}
        />
      )}
      {filter && (
        <p role="status">
          {t('team.shown', { shown: shown.length, all: members.length })}
        </p>
      )}
      {shown.map((member) => (
        <MemberRow
          key={member.userId}
          businessId={businessId}
          member={member}
          departments={departments}
        />
      ))}
    </Panel>
  );
};
