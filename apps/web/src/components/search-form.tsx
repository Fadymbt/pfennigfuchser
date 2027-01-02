import { useId } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';

type SearchFormProps = {
  label: string;
  submitLabel: string;
  value: string;
  onSearch: (value: string) => void;
};

export const SearchForm = ({
  label,
  submitLabel,
  value,
  onSearch,
}: SearchFormProps) => {
  const id = useId();

  return (
    <search>
      <form
        className="grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const input = new FormData(event.currentTarget).get('search');
          onSearch((input as string).trim());
        }}
      >
        <Label htmlFor={id}>{label}</Label>
        <div className="flex gap-3">
          {/* The key shows the new value after a click on "Back". */}
          <Input
            key={value}
            id={id}
            type="search"
            name="search"
            maxLength={200}
            defaultValue={value}
          />
          <Button type="submit">{submitLabel}</Button>
        </div>
      </form>
    </search>
  );
};
