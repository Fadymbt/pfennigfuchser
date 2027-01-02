type Amount = { label: string; value: string };

type AmountsProps = { rows: Amount[]; total: Amount };

/** Amounts under each other, with the total in bold at the end. */
export const Amounts = ({ rows, total }: AmountsProps) => (
  <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 tabular-nums">
    {rows.map(({ label, value }) => (
      <div key={label} className="contents">
        <dt>{label}</dt>
        <dd className="text-right">{value}</dd>
      </div>
    ))}
    <div className="col-span-full grid grid-cols-subgrid border-t pt-2 text-base font-semibold">
      <dt>{total.label}</dt>
      <dd className="text-right">{total.value}</dd>
    </div>
  </dl>
);
