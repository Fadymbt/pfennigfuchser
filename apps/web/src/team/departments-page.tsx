import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ErrorMessage, Field, Form } from '@/components/form';
import { Actions, Page } from '@/components/page';
import { Panel, Row } from '@/components/panel';
import { Button } from '@/components/ui/button';
import {
  canSee,
  type Department,
  useAddDepartment,
  useChangeDepartment,
  useCurrentTeam,
} from './team';

type DepartmentRowProps = {
  businessId: string;
  department: Department;
  memberCount: number;
};

const DepartmentRow = ({
  businessId,
  department,
  memberCount: count,
}: DepartmentRowProps) => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const change = useChangeDepartment(businessId);
  const { id, name, isArchived } = department;

  return (
    <Row
      title={name}
      text={
        <>
          <Link
            to={{ pathname: '../team', search: `?department=${id}` }}
            aria-label={t('team.countIn', { count, name })}
          >
            {t('team.count', { count })}
          </Link>
          {isArchived && ` · ${t('team.archived')}`}
        </>
      }
      actions={
        <Actions>
          <Button
            variant="outline"
            aria-expanded={isEditing}
            aria-label={isEditing ? undefined : t('team.renameFor', { name })}
            onClick={() => {
              setIsEditing(!isEditing);
            }}
          >
            {t(isEditing ? 'common.close' : 'team.rename')}
          </Button>
          <Button
            variant="outline"
            aria-label={t(isArchived ? 'team.restoreFor' : 'team.archiveFor', {
              name,
            })}
            disabled={change.isPending}
            onClick={() => {
              change.mutate({ ...department, isArchived: !isArchived });
            }}
          >
            {t(isArchived ? 'team.restore' : 'team.archive')}
          </Button>
        </Actions>
      }
    >
      {isEditing ? (
        <Form
          submitLabel={t('business.save')}
          isPending={change.isPending}
          error={change.error}
          onSubmit={({ name = '' }) => {
            change.mutate(
              { ...department, name },
              {
                onSuccess: () => {
                  setIsEditing(false);
                },
              },
            );
          }}
        >
          <Field
            label={t('team.departmentName')}
            name="name"
            maxLength={100}
            defaultValue={name}
          />
        </Form>
      ) : (
        <ErrorMessage error={change.error} />
      )}
    </Row>
  );
};

export const DepartmentsPage = () => {
  const { t } = useTranslation();
  const { businessId, departments, members } = useCurrentTeam();
  const add = useAddDepartment(businessId);

  return (
    <Page title={t('team.departments')}>
      <Panel title={t('team.allDepartments')} text={t('team.departmentsText')}>
        {departments.map((department) => (
          <DepartmentRow
            key={department.id}
            businessId={businessId}
            department={department}
            memberCount={
              members.filter((member) => canSee(member, department.id)).length
            }
          />
        ))}
        <Form
          // A new key empties the form after each new department.
          key={departments.length}
          submitLabel={t('team.addDepartment')}
          isPending={add.isPending}
          error={add.error}
          onSubmit={({ name = '' }) => {
            add.mutate(name);
          }}
        >
          <Field label={t('team.newDepartment')} name="name" maxLength={100} />
        </Form>
      </Panel>
    </Page>
  );
};
