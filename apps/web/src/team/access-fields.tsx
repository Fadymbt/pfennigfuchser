import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { roles } from '@/business/business';
import { CheckGroup, SelectField } from '@/components/form';
import type { Access, Department } from './team';

type AccessFieldsProps = { value: Access; departments: Department[] };

/** The role and the departments of a member or an invitation. */
export const AccessFields = ({ value, departments }: AccessFieldsProps) => {
  const { t } = useTranslation();
  const [role, setRole] = useState(value.role);

  return (
    <>
      <SelectField
        label={t('team.role')}
        name="role"
        value={role}
        options={roles.map((role) => ({
          value: role,
          label: t(`team.roleOptions.${role}`),
        }))}
        onValueChange={setRole}
      />
      {/* With one department there is nothing to choose. */}
      {role !== 'owner' && departments.length > 1 && (
        <CheckGroup
          title={t('team.departments')}
          name="departmentIds"
          options={departments.map(({ id, name, isArchived }) => ({
            value: id,
            label: isArchived ? `${name} (${t('team.archived')})` : name,
          }))}
          defaultValues={value.departmentIds}
        />
      )}
    </>
  );
};

/** Reads what the user chose in AccessFields. */
export const readAccess = (
  form: FormData,
  departments: Department[],
): Access => {
  const [first] = departments;

  return {
    role: form.get('role') as Access['role'],
    departmentIds:
      first && departments.length === 1
        ? [first.id]
        : (form.getAll('departmentIds') as string[]),
  };
};
