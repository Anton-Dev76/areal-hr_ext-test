exports.up = (pgm) => {
  pgm.addColumn('files', {
    deleted_at: { type: 'timestamptz' },
  });
};

exports.down = (pgm) => {
  pgm.dropColumn('files', 'deleted_at');
};
