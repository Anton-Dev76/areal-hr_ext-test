exports.up = (pgm) => {
  pgm.dropConstraint('file_categories', 'file_categories_name_key');
  pgm.createIndex('file_categories', 'name', {
    name: 'file_categories_active_name_unique',
    unique: true,
    where: 'deleted_at IS NULL',
  });
};

exports.down = (pgm) => {
  pgm.dropIndex('file_categories', 'name', { name: 'file_categories_active_name_unique' });
  pgm.addConstraint('file_categories', 'file_categories_name_key', { unique: 'name' });
};
