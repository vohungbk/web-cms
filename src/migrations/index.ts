import * as migration_20261023_090729_initial from './20261023_090729_initial';
import * as migration_20261027_032553_list_pages from './20261027_032553_list_pages';

export const migrations = [
  {
    up: migration_20261023_090729_initial.up,
    down: migration_20261023_090729_initial.down,
    name: '20261023_090729_initial',
  },
  {
    up: migration_20261027_032553_list_pages.up,
    down: migration_20261027_032553_list_pages.down,
    name: '20261027_032553_list_pages'
  },
];
