exports.up = (pgm) => {
  pgm.addColumn('hr_operations', {
    salary: { type: 'numeric(12,2)' },
    deleted_at: { type: 'timestamptz' },
  });
};

exports.down = (pgm) => {
  pgm.dropColumns('hr_operations', ['salary', 'deleted_at']);
};
